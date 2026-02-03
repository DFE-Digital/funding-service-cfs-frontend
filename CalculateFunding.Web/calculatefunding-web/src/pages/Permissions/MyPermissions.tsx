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

export function MyPermissions(): JSX.Element {
  const permissions: FundingStreamPermissions[] = useSelector(
    (state: IStoreState) => state.userState.fundingStreamPermissions
  );
  const pageTitle = (document.title = "View your permissions");
  const { errors, addError } = useErrors();
  const [selectedFundingStreamId, setSelectedFundingStreamId] = useState<string | undefined>();
  const history = useHistory();

  function onFundingStreamChange(e: React.ChangeEvent<HTMLSelectElement>) {
  setSelectedFundingStreamId(e.target.value);
}

function goToPermissionsPage() {
  if (!selectedFundingStreamId) return;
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
              <select
                id="funding-stream"
                name="funding-stream"
                className="govuk-select"
                value={selectedFundingStreamId ?? ""}
                onChange={onFundingStreamChange}
                aria-describedby="funding-stream-hint"
              >
                <option value=""></option>
                {permissions
                  .sort((a, b) =>
                    (a.fundingStreamName ?? a.fundingStreamId).localeCompare(
                      b.fundingStreamName ?? b.fundingStreamId
                    )
                  )
                  .map((p) => (
                    <option key={p.fundingStreamId} value={p.fundingStreamId}>
                      {p.fundingStreamName}
                    </option>
                  ))}
              </select>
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


