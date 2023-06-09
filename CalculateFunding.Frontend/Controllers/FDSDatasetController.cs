using System.Collections.Generic;
using System.Threading.Tasks;
using AutoMapper;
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
        private readonly IMapper _mapper;

        public FDSDatasetController(IFDSApiClient fdsApiClient, ILogger logger, IMapper mapper, IAuthorizationHelper authorizationHelper)
        {
            Guard.ArgumentNotNull(fdsApiClient, nameof(fdsApiClient));
            Guard.ArgumentNotNull(logger, nameof(logger));
            Guard.ArgumentNotNull(mapper, nameof(mapper));
            Guard.ArgumentNotNull(authorizationHelper, nameof(authorizationHelper));

            _fdsApiClient = fdsApiClient;
            _logger = logger;
            _mapper = mapper;
            _authorizationHelper = authorizationHelper;
        }



        [HttpGet]
        [Route("api/fds/datasets/get-datasets-for-fundingstream/{fundingStreamId}")]
        public async Task<IActionResult> GetDatasetsForFundingStream(string fundingStreamId)
        {
            Guard.ArgumentNotNull(fundingStreamId, nameof(fundingStreamId));

            ApiResponse<IEnumerable<DatasetDefinitionByFundingStream>> result =
                await _fdsApiClient.GetDatasetForFundingStream(fundingStreamId);

            return result.Handle(nameof(DatasetDefinitionByFundingStream),
                onSuccess: x => Ok(x.Content),
                onNotFound: x => NotFound("No FDS data schemas exist for the selected funding stream"));
        }
    }
}
