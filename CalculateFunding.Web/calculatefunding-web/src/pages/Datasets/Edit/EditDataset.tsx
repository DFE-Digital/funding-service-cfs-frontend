import React, { useEffect, useState } from "react";
import { RouteComponentProps, useHistory, useLocation } from "react-router";
import { LoadingStatus } from "../../../components/LoadingStatus";
import { Main } from "../../../components/Main";
import { useErrors } from "../../../hooks/useErrors";
import { useSpecificationSummary } from "../../../hooks/useSpecificationSummary";
import { Section } from "../../../types/Sections";
import { Breadcrumbs, Breadcrumb } from "components/Breadcrumbs";
import { MultipleErrorSummary } from "components/MultipleErrorSummary";
import { Link } from "react-router-dom";
import { useFundingConfiguration } from "hooks/useFundingConfiguration";
import * as datasetService from "../../../services/datasetService";
import { DateTimeFormatter } from "components/DateTimeFormatter";
import { DatasetSchemaVerionRequestModel } from "types/Datasets/DatasetSchemaVerionRequestModel";
import { LoadingStatusNotifier } from "components/LoadingStatusNotifier";

export interface EditDatasetRouteProps {
  specificationId: string;
}

export function EditDataset({
  match,
}: RouteComponentProps<EditDatasetRouteProps>): JSX.Element {
  const specificationId = match.params.specificationId;
  const history = useHistory();
  const { errors, addError,} = useErrors();
  const { specification, isLoadingSpecification } = useSpecificationSummary(specificationId, (err) =>
    addError({
      error: err,
      description: "Error while loading specification",
    })
  );
  const fundingPeriodId = specification && specification?.fundingPeriod?.id;
  const fundingStreamId =
    (specification?.fundingStreams?.length && specification?.fundingStreams[0].id) || "";
  const { fundingConfiguration, isLoadingFundingConfiguration } = useFundingConfiguration(
    fundingStreamId,
    fundingPeriodId,
    (err) => addError({ error: err, description: "Error while loading funding configuration" })
  );

  const dataset : any = useLocation().state;     
  const description = dataset.ds.relationshipDescription;
  const [datasetDescription, setDatasetDescription] = useState<string>(description);
  const [isUpdating, setIsUpdating] = useState(false)  
  const [isSaveDisabled, setIsSaveDisabled] = useState(false)  
  const [newDataSchema, setNewDataSchema] = useState<any>();
  const model : DatasetSchemaVerionRequestModel = {
      DatasetDefinitionName : dataset.ds.definition.name,
      FundingPeriodCode : specification ? specification.fundingPeriod?.id : "",
      FundingStreamCode : fundingStreamId,}
  useEffect(() => {      
    datasetService.getNewFdsDatasetSchemaVersion(model).then(response => {setNewDataSchema(response.data)})    
  }, [])  

async function submitUpdateDataset() {
  if (dataset.ds && newDataSchema && datasetDescription) {
      setIsUpdating(true);
      await datasetService.updateFdsDatasetSchemaVersionOfRelationship(dataset.ds.id, newDataSchema.id, datasetDescription)
          .then(() => {
              setIsUpdating(false);
              setIsSaveDisabled(false)
              const latestVersion = newDataSchema.version;
              const dataSchema = newDataSchema.name;
              const datasetName = dataset.ds.name;
              history.push(`/ViewSpecification/${specificationId}?showDatasets=true`, { latestVersion, dataSchema, datasetName, isSuccess:true });
          })
          .catch((error) => {
              addError({
                error: error,
              });
            setIsUpdating(false);
            setIsSaveDisabled(true);
          });
  }
}

function changeDatasetDescription(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const value = e.target.value;
    if (value) {
      setDatasetDescription(value);
    } else {
      setDatasetDescription(description);
    }
  }

  document.title = "Edit dataset - Calculate funding";
    
  return (
    <Main location={Section.Specifications}>      
      <Breadcrumbs>
        <Breadcrumb name="Home" url="/" />
        <Breadcrumb name={"View specifications"} url={"/SpecificationsList"} />
        <Breadcrumb
          name={specification ? specification.name : "specification"}
          url={`/ViewSpecification/${specificationId}`}
        />
      </Breadcrumbs>
      <MultipleErrorSummary errors={errors} />

      <LoadingStatusNotifier
        notifications={[
          {
            isActive: isUpdating,
            title: "Checking for errors using calculations based on this data schema",
            subTitle: "This could take a few minutes...",
            description:"Do not refresh the page. You will be redirected automatically."
          }
        ]}
      />
      {(isLoadingSpecification || isLoadingFundingConfiguration || !newDataSchema ) && (
        <LoadingStatus
        title={"Loading dataset"}
        hidden={newDataSchema}
        description={"Please wait whilst dataset is loading"}
      />
      )}
      { specification && fundingConfiguration && newDataSchema && !isLoadingFundingConfiguration && !isUpdating && (
        <div className="govuk-grid-row">
          <div className="govuk-grid-column-full">
              <h1 className="govuk-heading-xl govuk-!-margin-bottom-1">{specification.name}</h1>
              <span className="govuk-caption-l govuk-!-margin-bottom-7">
                {specification.fundingStreams[0].name} for {specification.fundingPeriod.name}
              </span>
              <h2 className="govuk-heading-l">Edit data set</h2>

              <div className="govuk-form-group govuk-!-margin-bottom-7"> 
                <label className="govuk-heading-m govuk-!-margin-bottom-1" >
                  <strong> Name of the data set </strong>
                </label>       
                <p className="govuk-body" >
                  {dataset.ds.name}
                </p>                
              </div>

              <div className="govuk-form-group govuk-!-margin-bottom-7"> 
                <label className="govuk-heading-m govuk-!-margin-bottom-1" >
                  <strong> Name of the data schema </strong>
                </label>       
                <p className="govuk-body" >
                  {newDataSchema.name}
                </p>                
              </div>   

              <div className="govuk-form-group govuk-!-margin-bottom-7"> 
                <label className="govuk-heading-m govuk-!-margin-bottom-1" >
                  <strong> New data schema version </strong>
                </label>       
                <p className="govuk-body" >
                  V{newDataSchema.version}
                </p>                
              </div>      

            <table className="govuk-table govuk-!-margin-bottom-8" >
            <thead className="govuk-table__head">
              <tr className="govuk-table__row">
                <th scope="col" className="govuk-table__header govuk-!-width-one-quarter">
                  Data schema version
                </th>            
                <th scope="col" className="govuk-table__header govuk-!-width-one-quarter">
                  Last updated
                </th>
                <th scope="col" className="govuk-table__header govuk-!-width-one-quarter">
                  Updated by
                </th>
                <th scope="col" className="govuk-table__header govuk-!-width-one-quarter">
                  Change notes
                </th>
              </tr>
            </thead>
            <tbody className="govuk-table__body">             
                  <tr className="govuk-table__row">
                    <td className="govuk-table__cell"><strong>V{newDataSchema.version}</strong></td>                  
                    <td className="govuk-table__cell"><DateTimeFormatter date={newDataSchema.lastUpdatedDt}/></td>   
                    <td className="govuk-table__cell">{newDataSchema.lastUpdatedBy}</td>                  
                    <td className="govuk-table__cell">
                      {newDataSchema.comment}
                    </td>                    
                  </tr>            
            </tbody>
          </table>           

          <div className="govuk-form-group govuk-!-margin-bottom-8"> 
            <label className="govuk-label" htmlFor="description">
                <strong>Description</strong>
            </label>
            <span  className="govuk-hint govuk-!-margin-bottom-2">
              Add more details on why you are making this update
            </span>

            <textarea
              className="govuk-textarea"
              id="description"
              name="description"
              onChange={changeDatasetDescription}
              data-testid={"description-textarea"}
              rows={8}
            ></textarea>
          </div>
            <button
              className="govuk-button govuk-!-margin-right-1"
              data-module="govuk-button"
              disabled={isSaveDisabled}
              onClick={submitUpdateDataset}
            >
              Save
            </button>
            <Link
              to={`/ViewSpecification/${specificationId}?showDatasets=true`}
              className="govuk-button govuk-button--secondary govuk-!-margin-left-1"
              data-module="govuk-button"
            >
              Cancel
            </Link>
          </div>
        </div>
      )}
    </Main>
  );
}

