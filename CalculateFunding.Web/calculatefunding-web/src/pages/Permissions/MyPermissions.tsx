import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Main } from "../../components/Main";
import { MultipleErrorSummary } from "../../components/MultipleErrorSummary";
import { Title } from "../../components/Title";
import { WarningText } from "../../components/WarningText";
import { useErrors } from "../../hooks/useErrors";
import { IStoreState } from "../../reducers/rootReducer";
import { FundingStreamPermissions } from "../../types/FundingStreamPermissions";
import { Section } from "../../types/Sections";
import { useHistory } from "react-router-dom";
import { AutoComplete } from "components/AutoComplete";
import { LoadingFieldStatus } from "components/LoadingFieldStatus";

export function MyPermissions(): JSX.Element {
  const permissions: FundingStreamPermissions[] = useSelector(
    (state: IStoreState) => state.userState.fundingStreamPermissions
  );
  const pageTitle = (document.title = "View your permissions");
  const { errors, addError } = useErrors();
  const [selectedFundingStreamId, setSelectedFundingStreamId] = useState<string | undefined>();
  const history = useHistory();

  const onFundingStreamChange = (name: string) => {
    if (!permissions) return;
    const match = permissions
      .sort((a, b) => (a.fundingStreamName ?? a.fundingStreamId).localeCompare(b.fundingStreamName ?? b.fundingStreamId))
      .find((fs) => fs.fundingStreamName === name);
      
    setSelectedFundingStreamId(match?.fundingStreamId ?? "");
  };

  function goToPermissionsPage() {
    if (!selectedFundingStreamId) {
      addError({ error: "Select a funding stream", fieldName: "fundingStream" });
      setSelectedFundingStreamId(undefined);
      return;
    }
  history.push(`/permissions/MyPermissions/${selectedFundingStreamId}/admin`);
}
  return (
    <Main location={Section.Permissions}>
      <Title
        title={pageTitle}
        description="Start typing to select a funding stream and view your approval, editing and release permissions."
        includeBackLink={true}
      />

      <MultipleErrorSummary errors={errors} />

      {permissions && permissions.length === 0 && (
        <WarningText
          text="You have read only access for all funding streams"
          className="govuk-!-margin-top-4"
        />
      )}
      {permissions && permissions.length > 0 && (
        <section className="govuk-grid-row govuk-!-margin-top-2">
          <div className="govuk-grid-column-two-thirds">
            <div className="govuk-form-group">
              <div className="govuk-form-group">
                <label className="govuk-label" htmlFor="fundingStream">
                  <h2>Select funding stream</h2>
                </label>
                <div id="fundingStream" className="govuk-hint">
                  Start typing to select a funding stream you administer.
                </div>
                {permissions ? (
                  <AutoComplete
                    suggestions={permissions
                      .sort((a, b) => (a.fundingStreamName ?? a.fundingStreamId)
                        .localeCompare(b.fundingStreamName ?? b.fundingStreamId))
                      .map((fs) => fs.fundingStreamName)
                      .filter((name): name is string => !!name)} // <- filter undefined
                    callback={onFundingStreamChange}
                  />) : (
                  <LoadingFieldStatus title="Loading..." />
                )}
              </div>
            </div>
            
             <button
                type="button"
                className="govuk-button govuk-!-margin-right-1"
                onClick={goToPermissionsPage}
              >
                Continue
              </button>

          </div>
        </section>
      )}
    </Main>
  );
}


