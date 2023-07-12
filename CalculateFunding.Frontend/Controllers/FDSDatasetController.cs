using System.Collections.Generic;
using System.Threading.Tasks;
using CalculateFunding.Common.ApiClient.FDS;
using CalculateFunding.Common.ApiClient.FDS.Models;
using CalculateFunding.Common.ApiClient.Models;
using CalculateFunding.Common.Utility;
using CalculateFunding.Frontend.Helpers;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace CalculateFunding.Frontend.Controllers
{
    public class FDSDatasetController : Controller
    {
        private readonly IFDSApiClient _fdsApiClient;
        private readonly IAuthorizationHelper _authorizationHelper;
        private readonly ILogger _logger;

        public FDSDatasetController(IFDSApiClient fdsApiClient, ILogger logger, IAuthorizationHelper authorizationHelper)
        {
            Guard.ArgumentNotNull(fdsApiClient, nameof(fdsApiClient));
            Guard.ArgumentNotNull(logger, nameof(logger));
            Guard.ArgumentNotNull(authorizationHelper, nameof(authorizationHelper));

            _fdsApiClient = fdsApiClient;
            _logger = logger;
            _authorizationHelper = authorizationHelper;
        }



        [HttpGet]
        [Route("api/fds/datasets/get-datasets-for-fundingstream/{fundingStreamId}/{fundingPeriodId}")]
        public async Task<IActionResult> GetDatasetsForFundingStream(string fundingStreamId, string fundingPeriodId)
        {
            Guard.ArgumentNotNull(fundingStreamId, nameof(fundingStreamId));
            Guard.ArgumentNotNull(fundingPeriodId, nameof(fundingPeriodId));

            ApiResponse<IEnumerable<DatasetDefinitionByFundingStream>> result =
                await _fdsApiClient.GetFDSDataSchema(fundingStreamId, fundingPeriodId);

            return result.Handle(nameof(DatasetDefinitionByFundingStream),
                onSuccess: x => Ok(x.Content),
                onNotFound: x => NotFound("No FDS data schemas exist for the selected funding stream"));
        }
    }
}
