import { useFeatureFlags } from "hooks/useFeatureFlags";
import React from "react";
import { useEffect, useState } from "react";
import { RouteComponentProps, useHistory } from "react-router";
import * as QueryString from "query-string";
import { Breadcrumb, Breadcrumbs } from "../../components/Breadcrumbs";
import JobBanner from "../../components/Jobs/JobBanner";
import { LoadingStatusNotifier } from "../../components/LoadingStatusNotifier";
import { Main } from "../../components/Main";
import { MultipleErrorSummary } from "../../components/MultipleErrorSummary";
import { PermissionStatus } from "../../components/PermissionStatus";
import { ViewSpecificationSummary } from "../../components/Specifications/ViewSpecificationSummary";
import { ViewSpecificationTabs } from "../../components/Specifications/ViewSpecificationTabs";
import { useErrorContext } from "../../context/ErrorContext";
import { useSpecificationPermissions } from "../../hooks/Permissions/useSpecificationPermissions";
import { useSpecsSelectedForFunding } from "../../hooks/Specifications/useSpecsSelectedForFunding";
import { useViewSpecificationJobs } from "../../hooks/Specifications/useViewSpecificationJobs";
import { useSpecificationSummary } from "../../hooks/useSpecificationSummary";
import { Permission } from "../../types/Permission";
import { Section } from "../../types/Sections";
import { useLocation } from "react-router";

export interface ViewSpecificationRoute {
  specificationId: string;
  [key: string]: any;
}

export function ViewSpecification({ match }: RouteComponentProps<ViewSpecificationRoute>): JSX.Element {
  const specificationId = match.params.specificationId;
  const { enableNewFundingManagement } = useFeatureFlags();
  const location = useLocation();
  const {
    state: errors,
    addErrorToContext: addError,
    clearErrorsFromContext: clearErrorMessages,
  } = useErrorContext();
  const { specification, isLoadingSpecification } = useSpecificationSummary(specificationId, (err) =>
    addError({
      error: err,
      description: "Error while loading specification",
    })
  );
  const fundingStream = specification?.fundingStreams ? specification.fundingStreams[0] : undefined;
  const { missingPermissions, isPermissionsFetched } = useSpecificationPermissions(specificationId, [
    Permission.CanApproveSpecification,
    Permission.CanChooseFunding,
    Permission.CanApproveAllCalculations,
  ]);
  const [selectedForFundingSpecId, setSelectedForFundingSpecId] = useState<string | undefined>();
  const { isLoadingSpecsSelectedForFunding } = useSpecsSelectedForFunding(
    specification?.fundingPeriod?.id,
    fundingStream?.id,
    {
      enabled:
        !!fundingStream?.id?.length &&
        !!specification?.fundingPeriod?.id &&
        !specification.isSelectedForFunding,
      onSuccess: (data) => setSelectedForFundingSpecId(data?.find((x) => !!x.id)?.id),
    }
  );
  const {
    monitorApproveAllCalculationsJob,
    monitorConverterWizardJob,
    monitorRefreshFundingJob,
    monitorAssignTemplateCalculationsJob,
    converterWizardJob,
    approveAllCalculationsJob,
    isRefreshJobMonitoring,
    isApproveCalcsJobMonitoring,
    lastConverterWizardReportDate,
    isSpinnerActive,
  } = useViewSpecificationJobs({
    specificationId,
    addError,
    onSuccessfulRefreshFunding,
  });
  const history = useHistory();

  useEffect(() => {
    document.title = "Specification Results - Calculate funding";
    if (specification?.id) {
      monitorConverterWizardJob();
      monitorAssignTemplateCalculationsJob();
    }
    clearErrorMessages();
  }, [specification?.id]);

  function ApproveFundingOverviewUri(
    specificationId: string,
    fundingStreamId: string | undefined,
    fundingPeriodId: string | undefined
  ): string {
    return enableNewFundingManagement
      ? `/FundingManagement/Approve/Results/${fundingStreamId}/${fundingPeriodId}/${specificationId}`
      : `/Approvals/SpecificationFundingApproval/${fundingStreamId}/${fundingPeriodId}/${specificationId}`;
  }

  async function onSuccessfulRefreshFunding() {
    clearErrorMessages();
    history.push(
      ApproveFundingOverviewUri(specificationId, fundingStream?.id, specification?.fundingPeriod.id)
    );
  }
  const isLoadingSomething = isLoadingSpecification || isApproveCalcsJobMonitoring || isRefreshJobMonitoring || isSpinnerActive;
  const params = QueryString.parse(location.search);

  return (
    <Main location={Section.Specifications}>
      <Breadcrumbs>
        <Breadcrumb name="Home" url="/" />
        <Breadcrumb name={"View specifications"} url={"/SpecificationsList"} />
      </Breadcrumbs>
      <PermissionStatus requiredPermissions={missingPermissions} hidden={false} />
      <MultipleErrorSummary errors={errors} />
      {(params.datasetCreated != undefined) && (
      <div className="govuk-notification-banner govuk-notification-banner--success" role="alert" aria-labelledby="govuk-notification-banner-title" data-module="govuk-notification-banner">
        <div className="govuk-notification-banner__header"><h2 className="govuk-notification-banner__title" id="govuk-notification-banner-title">Success</h2></div>
        <div className="govuk-notification-banner__content"><p className="govuk-heading-s">{params.datasetCreated } dataset added successfully</p></div></div>
      )}
      <LoadingStatusNotifier
        notifications={[
          {
            isActive: isLoadingSpecification,
            title: "Loading specification",
            description: "Please wait, this could take several minutes",
          },
          {
            isActive: isApproveCalcsJobMonitoring,
            title: "Background job is running",
            subTitle: "Approving calculations",
            description: "Please wait, this could take several minutes",
          },
          {
            isActive: isRefreshJobMonitoring,
            title: "Background job is running",
            subTitle: "Refreshing funding",
            description: "Please wait, this could take several minutes",
          },
          {
            isActive: isSpinnerActive,
            title: "Background job is running",
            subTitle: "Assigning Template Calculations",
            description: "Please wait while template calculations are applied",
          },
        ]}
      />
      {!isLoadingSomething &&
        ((!!converterWizardJob && !converterWizardJob.isSuccessful) ||
          (!!approveAllCalculationsJob && !approveAllCalculationsJob.isActive)) && (
          <div className="govuk-form-group">
            <JobBanner
              job={approveAllCalculationsJob}
              notificationSettings={[
                {
                  jobTypes: [],
                  showActive: false,
                  showFailed: true,
                  showSuccessful: true,
                },
              ]}
            />
            <JobBanner job={converterWizardJob} />
          </div>
        )}
      {!isLoadingSomething &&
        !!specification &&
        !!fundingStream &&
        !isApproveCalcsJobMonitoring &&
        !isRefreshJobMonitoring && (
          <>
            <ViewSpecificationSummary
              specificationId={specificationId}
              isLoadingSelectedForFunding={isLoadingSpecsSelectedForFunding}
              monitorApproveAllCalculationsJob={monitorApproveAllCalculationsJob}
              monitorRefreshFundingJob={monitorRefreshFundingJob}
              selectedForFundingSpecId={selectedForFundingSpecId}
            />
            <ViewSpecificationTabs
              specification={specification}
              approveAllCalculationsJob={approveAllCalculationsJob}
              lastConverterWizardReportDate={lastConverterWizardReportDate}
              monitorAssignTemplateCalculationsJob={monitorAssignTemplateCalculationsJob}
            />
          </>
        )}
    </Main>
  );
}
