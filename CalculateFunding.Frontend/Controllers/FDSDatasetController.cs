using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Threading.Tasks;
using CalculateFunding.Common.ApiClient.DataSets;
using CalculateFunding.Common.ApiClient.DataSets.Models;
using CalculateFunding.Common.ApiClient.FDS;
using CalculateFunding.Common.ApiClient.FDS.Models;
using CalculateFunding.Common.ApiClient.Models;
using CalculateFunding.Common.ApiClient.Policies;
using CalculateFunding.Common.Utility;
using CalculateFunding.Frontend.Extensions;
using CalculateFunding.Frontend.Helpers;
using CalculateFunding.Common.Helpers;
using Microsoft.AspNetCore.Mvc;
using Serilog;
using DatasetDefinitionByFundingStream = CalculateFunding.Common.ApiClient.FDS.Models.DatasetDefinitionByFundingStream;

namespace CalculateFunding.Frontend.Controllers
{
    public class FDSDatasetController : Controller
    {
        private readonly IFDSApiClient _fdsApiClient;
        private readonly IAuthorizationHelper _authorizationHelper;
        private readonly ILogger _logger;
        private readonly IDatasetsApiClient _datasetApiClient;
        private IPoliciesApiClient _policiesApiClient;

        public FDSDatasetController(IFDSApiClient fdsApiClient, ILogger logger, IAuthorizationHelper authorizationHelper,
            IDatasetsApiClient datasetApiClient, IPoliciesApiClient policiesApiClient)
        {
            Guard.ArgumentNotNull(fdsApiClient, nameof(fdsApiClient));
            Guard.ArgumentNotNull(logger, nameof(logger));
            Guard.ArgumentNotNull(authorizationHelper, nameof(authorizationHelper));
            Guard.ArgumentNotNull(datasetApiClient, nameof(_datasetApiClient));
            Guard.ArgumentNotNull(policiesApiClient, nameof(policiesApiClient));

            _fdsApiClient = fdsApiClient;
            _logger = logger;
            _authorizationHelper = authorizationHelper;
            _datasetApiClient = datasetApiClient;
            _policiesApiClient = policiesApiClient;
        }

        [HttpGet]
        [Route("api/fds/datasets/get-datasets-for-fundingstream/{fundingStreamId}/{fundingPeriodId}")]
        public async Task<IActionResult> GetDatasetsForFundingStream(string fundingStreamId, string fundingPeriodId)
        {
            Guard.ArgumentNotNull(fundingStreamId, nameof(fundingStreamId));
            Guard.ArgumentNotNull(fundingPeriodId, nameof(fundingPeriodId));

            ApiResponse<IEnumerable<DatasetDefinitionByFundingStream>> result =
                await _fdsApiClient.GetFDSDataSchema(fundingStreamId, fundingPeriodId);

            List<DatasetDefinitionByFundingStream> fdsDataSchemaContents = result.Content.ToList();

            if (AdultStream.IsExists(fundingStreamId))
            {
                const string MultiYearSchemaName = "Master Allocation Sheet";

                var fundingConfigurationResponse = await _policiesApiClient.GetFundingConfiguration(fundingStreamId, fundingPeriodId);
                if (fundingConfigurationResponse != null && fundingConfigurationResponse.Content.AdultNonApplicableSchemas != null)
                {
                    fdsDataSchemaContents = fdsDataSchemaContents.Where(_ => !fundingConfigurationResponse.Content.AdultNonApplicableSchemas.Contains(_.Name)).ToList();
                }
                //Do it only if the multiyear schema is not present in the avoided list.
                if (fdsDataSchemaContents.Where(_ => _.Name.Equals(MultiYearSchemaName)).Any())
                {
                    fdsDataSchemaContents.RemoveAll(item => item.Name == "Master Allocation Sheet");

                    string lastYearFundingPeriod = FormatStrings.GetPreviousFundingPeriod(fundingPeriodId, 1);
                    string secondLastYearFundingPeriod = FormatStrings.GetPreviousFundingPeriod(fundingPeriodId, 2);
                    string thirdLastYearFundingPeriod = FormatStrings.GetPreviousFundingPeriod(fundingPeriodId, 3);

                    //Todo - Add cancellation token to fdsapi and use it in loop to get data for the further optimization and generic implementation
                    ApiResponse<IEnumerable<DatasetDefinitionByFundingStream>> resultForLastYear =
                        await _fdsApiClient.GetFDSDataSchema(fundingStreamId, lastYearFundingPeriod);

                    UpdateFDSDataSchemaByYear(fundingStreamId, lastYearFundingPeriod, MultiYearSchemaName, fdsDataSchemaContents, resultForLastYear.Content);

                    ApiResponse<IEnumerable<DatasetDefinitionByFundingStream>> resultForSecondLastYear =
                        await _fdsApiClient.GetFDSDataSchema(fundingStreamId, secondLastYearFundingPeriod);

                    UpdateFDSDataSchemaByYear(fundingStreamId, secondLastYearFundingPeriod, MultiYearSchemaName, fdsDataSchemaContents, resultForSecondLastYear.Content);


                    ApiResponse<IEnumerable<DatasetDefinitionByFundingStream>> resultForThirdLastYear =
                        await _fdsApiClient.GetFDSDataSchema(fundingStreamId, thirdLastYearFundingPeriod);

                    UpdateFDSDataSchemaByYear(fundingStreamId, thirdLastYearFundingPeriod, MultiYearSchemaName, fdsDataSchemaContents, resultForThirdLastYear.Content);

                }
            }
            return result.Handle(nameof(DatasetDefinitionByFundingStream),
                onSuccess: x => Ok(fdsDataSchemaContents.OrderBy(_ => _.Name).ToList()),
                onNotFound: x => NotFound("No FDS data schemas exist for the selected funding stream"));
        }

        [HttpGet]
        [Route("api/fds/datasets/get-new-fds-dataschema-version")]
        public async Task<IActionResult> GetNewFdsDatasetSchemaVersion([FromQuery] string fundingStreamCode, [FromQuery] string fundingPeriodCode, [FromQuery] string datasetDefinitionName)
        {
            Guard.ArgumentNotNull(fundingPeriodCode, nameof(fundingPeriodCode));
            Guard.ArgumentNotNull(fundingStreamCode, nameof(fundingPeriodCode));
            Guard.ArgumentNotNull(datasetDefinitionName, nameof(datasetDefinitionName));

            ApiResponse<DatasetDefinitionViewModel> result = await _datasetApiClient.GetNewFDSDatasetSchemaVersion(fundingStreamCode, fundingPeriodCode, datasetDefinitionName);

            if (result.StatusCode == HttpStatusCode.PreconditionFailed)
            {
                _logger.Error(result.Message);
                return new PreconditionFailedResult(result.Message);
            }

            if (result.Content == null || result.StatusCode != HttpStatusCode.OK)
            {
                _logger.Error("Failed to find new FDS schema version");
                return new NotFoundResult();
            }

            DatasetDefinitionViewModel datasetDefinitionViewModel = new DatasetDefinitionViewModel
            {
                Id = result.Content.Id,
                Name = result.Content.Name.Replace("_FDS" + result.Content.Id, String.Empty),
                Description = result.Content.Description,
                Version = result.Content.Version,
                LastUpdatedBy = result.Content.LastUpdatedBy,
                LastUpdatedDt = result.Content.LastUpdatedDt,
                IsLatestVersion = result.Content.IsLatestVersion,
                Comment = result.Content.Comment
            };
            return new OkObjectResult(datasetDefinitionViewModel);
        }

        #region Private methods
        private async void UpdateFDSDataSchemaByYear(string fundingStreamId, string fundingPeriod, string schemaName, List<DatasetDefinitionByFundingStream> originalFDSDataSchemaContents, IEnumerable<DatasetDefinitionByFundingStream> previousFDSDataSchemaContents)
        {
            if (previousFDSDataSchemaContents != null && previousFDSDataSchemaContents.Any())
            {
                var masData = previousFDSDataSchemaContents.Where(_ => _.Name.Equals(schemaName)).FirstOrDefault();
                if (masData != null)
                {
                    masData.Name = $"{schemaName} {fundingPeriod}";
                    originalFDSDataSchemaContents.Add(masData);
                }
            }
            
        }
        #endregion
    }
}
