import axios, { AxiosResponse } from "axios";

import { DataschemaDetailsViewModel } from "../types/Datasets/DataschemaDetailsViewModel";



const fdsBaseUrl = "/api/fds/datasets";

export async function getFDSDatasetsForFundingStreamService(
    fundingStreamId: string
  ): Promise<AxiosResponse<DataschemaDetailsViewModel[]>> {
    return axios(`${fdsBaseUrl}/get-datasets-for-fundingstream/${fundingStreamId}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
  }
  
