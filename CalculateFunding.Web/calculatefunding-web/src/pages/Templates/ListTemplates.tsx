import React, { MouseEvent, useEffect, useState } from "react";
import { useHistory } from "react-router";
import { Link } from "react-router-dom";
import { AxiosError } from "axios";
import { useQuery } from "react-query";
import { DateTimeFormatter } from "../../components/DateTimeFormatter";
import { LoadingStatus } from "../../components/LoadingStatus";
import { Main } from "../../components/Main";
import { MultipleErrorSummary } from "../../components/MultipleErrorSummary";
import { PermissionStatus } from "../../components/PermissionStatus";

import {
  SearchSidebar,
  SearchFilterContainer,
  SearchFilterSection,
  SearchFiltersOuterContainer,
  SearchFilterSelectionPanel,
} from "../../components/SearchFilterContainer";

import { useToggle } from "../../hooks/useToggle";
import { Pagination } from "../../components/Pagination";
import { TextLink } from "../../components/TextLink";
import { useTemplatePermissions } from "../../hooks/TemplateBuilder/useTemplatePermissions";
import { useErrors } from "../../hooks/useErrors";

import { searchForTemplates } from "../../services/templateBuilderDatasourceService";

import { Section } from "../../types/Sections";
import {
  TemplatePermissions,
  TemplateStatus,
  TemplateSearchResponse,
} from "../../types/TemplateBuilderDefinitions";

import { TemplateSearchRequest } from "../../types/templateSearchRequest";
import { BackLink } from "components/BackLink";
import { FacetValue } from "types/Facet";

const SafeLink = Link as any;

export const ListTemplates = () => {
  const [searchCriteria, setSearchCriteria] = useState<TemplateSearchRequest>({
    pageNumber: 1,
    searchTerm: "",
    top: 99999,
    includeFacets: true,
    countOnly: false,
    currentPage: 1,
    fundingStreams: [],
    fundingPeriods: [],
    statuses: [],
  });

  const [allTemplates, setAllTemplates] = useState<any[]>([]);

  const { errors, addError } = useErrors();

  const { canCreateTemplate, missingPermissions } = useTemplatePermissions([TemplatePermissions.Create]);

  const isReadOnly = !canCreateTemplate;

  /*
    Template search is now inside this component.
    This replaces useTemplateSearch hook.
  */

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchCriteria.searchTerm,
    searchCriteria.fundingStreams,
    searchCriteria.fundingPeriods,
    searchCriteria.statuses,
  ]);

  const { data: templateSearchResponse, isLoading: isLoadingTemplateSearchResults } = useQuery<
    TemplateSearchResponse,
    AxiosError
  >(
    [
      "template-search",
      {
        searchTerm: searchCriteria.searchTerm,
        fundingStreams: searchCriteria.fundingStreams,
        fundingPeriods: searchCriteria.fundingPeriods,
        statuses: searchCriteria.statuses,
      },
    ],
    async () => {
      const response = await searchForTemplates(searchCriteria);

      setAllTemplates(response.data.results);

      return response.data;
    },
    {
      enabled: !!searchCriteria.pageNumber,

      onError: (err) =>
        addError({
          error: err,
          description: "Error while getting templates",
        }),
    }
  );

  const history = useHistory();

  const [searchInput, setSearchInput] = useState("");

  const [showFilters, setShowFilters] = useState(false);

  const [allFundingStreamFacets, setAllFundingStreamFacets] = useState<FacetValue[]>([]);

const [allFundingPeriodFacets, setAllFundingPeriodFacets] = useState<FacetValue[]>([]);

const [fundingStreamFacets, setFundingStreamFacets] = useState<FacetValue[]>([]);

const [fundingPeriodFacets, setFundingPeriodFacets] = useState<FacetValue[]>([]);

  const [statusFacets, setStatusFacets] = useState<FacetValue[]>([]);

  const { isExpanded: isTemplateExpanded, setExpanded: setTemplateExpanded } = useToggle();

  const { isExpanded: isFundingStreamExpanded, toggleExpanded: toggleFundingStreamExpanded } = useToggle();

  const { isExpanded: isFundingPeriodExpanded, toggleExpanded: toggleFundingPeriodExpanded } = useToggle();

  const { isExpanded: isStatusExpanded, toggleExpanded: toggleStatusExpanded } = useToggle();

  const pageSize = 10;

  const expandAllFilters = () => {
    setTemplateExpanded(true);
  };

  const collapseAllFilters = () => {
    setTemplateExpanded(false);
  };

  const handleTemplateLinkClick = (e: MouseEvent, templateId: string) => {
    e.preventDefault();

    if (e.shiftKey) {
      history.push(`/Templates/${templateId}/Edit?disableUndo=true`);
    } else {
      history.push(`/Templates/${templateId}/Edit`);
    }
  };

  const addFundingStreamFilter = (value: string) => {
    setAllTemplates([]);

    setSearchCriteria((prev) => ({
      ...prev,

      fundingStreams: [...prev.fundingStreams.filter((x) => x !== value), value],

      pageNumber: 1,
    }));
  };

  const removeFundingStreamFilter = (value: string) => {
    setSearchCriteria((prev) => ({
      ...prev,

      fundingStreams: prev.fundingStreams.filter((x) => x !== value),

      pageNumber: 1,
    }));
  };

  /*
    Funding period filters
  */

  const addFundingPeriodFilter = (value: string) => {
    setSearchCriteria((prev) => ({
      ...prev,

      fundingPeriods: [...prev.fundingPeriods.filter((x) => x !== value), value],

      pageNumber: 1,
    }));
  };

  const removeFundingPeriodFilter = (value: string) => {
    setSearchCriteria((prev) => ({
      ...prev,

      fundingPeriods: prev.fundingPeriods.filter((x) => x !== value),

      pageNumber: 1,
    }));
  };

  /*
    Status filters
  */

  const addStatusFilter = (value: string) => {
    setSearchCriteria((prev) => ({
      ...prev,

      statuses: [...prev.statuses.filter((x) => x !== value), value],

      pageNumber: 1,
    }));
  };

  const removeStatusFilter = (value: string) => {
    setSearchCriteria((prev) => ({
      ...prev,

      statuses: prev.statuses.filter((x) => x !== value),

      pageNumber: 1,
    }));
  };

  const filterBySearchTerm = (searchTerm: string) => {
    setSearchCriteria((prev) => ({
      ...prev,
      searchTerm,
      pageNumber: 1,
    }));
  };

const filterByFundingStreams = (searchTerm: string) => {
  const search = searchTerm.toLowerCase();

  setFundingStreamFacets(
    allFundingStreamFacets.filter((facet) =>
      facet.name.toLowerCase().includes(search)
    )
  );
};

const filterByFundingPeriods = (searchTerm: string) => {
  const search = searchTerm.toLowerCase();

  setFundingPeriodFacets(
    allFundingPeriodFacets.filter((facet) =>
      facet.name.toLowerCase().includes(search)
    )
  );
};

  const [currentPage, setCurrentPage] = useState(1);

  const setPagination = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  const filteredTemplates = allTemplates.filter((template) => {
    const matchesSearch =
      !searchCriteria.searchTerm ||
      template.name.toLowerCase().includes(searchCriteria.searchTerm.toLowerCase());

    const matchesFundingStream =
      searchCriteria.fundingStreams.length === 0 ||
      searchCriteria.fundingStreams.includes(template.fundingStreamName);

    const matchesFundingPeriod =
      searchCriteria.fundingPeriods.length === 0 ||
      searchCriteria.fundingPeriods.includes(template.fundingPeriodName);

    const matchesStatus =
      searchCriteria.statuses.length === 0 || searchCriteria.statuses.includes(template.status);

    return matchesSearch && matchesFundingStream && matchesFundingPeriod && matchesStatus;
  });

useEffect(() => {
  if (!allTemplates.length) {
    setAllFundingStreamFacets([]);
    setAllFundingPeriodFacets([]);
    setFundingStreamFacets([]);
    setFundingPeriodFacets([]);
    setStatusFacets([]);
    return;
  }

  const fundingStreamCounts = allTemplates.reduce(
    (acc, template) => {
      const name = template.fundingStreamName;

      if (!name) {
        return acc;
      }

      acc[name] = (acc[name] || 0) + 1;

      return acc;
    },
    {} as Record<string, number>
  );

  const fundingPeriodCounts = allTemplates.reduce(
    (acc, template) => {
      const name = template.fundingPeriodName;

      if (!name) {
        return acc;
      }

      acc[name] = (acc[name] || 0) + 1;

      return acc;
    },
    {} as Record<string, number>
  );

  const statusCounts = allTemplates.reduce(
    (acc, template) => {
      const name = template.status;

      if (!name) {
        return acc;
      }

      acc[name] = (acc[name] || 0) + 1;

      return acc;
    },
    {} as Record<string, number>
  );

  const fundingStreams: FacetValue[] = Object.entries(
  fundingStreamCounts
).map(([name, count]) => ({
  name,
  count: Number(count),
}));

const fundingPeriods: FacetValue[] = Object.entries(
  fundingPeriodCounts
).map(([name, count]) => ({
  name,
  count: Number(count),
}));

const statuses: FacetValue[] = Object.entries(statusCounts).map(
  ([name, count]) => ({
    name,
    count: Number(count),
  })
);

  setAllFundingStreamFacets(fundingStreams);
  setAllFundingPeriodFacets(fundingPeriods);

  setFundingStreamFacets(fundingStreams);
  setFundingPeriodFacets(fundingPeriods);

  setStatusFacets(statuses);
}, [allTemplates]);
  
  const pagedTemplates = filteredTemplates.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const startItem = filteredTemplates.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endItem = Math.min(currentPage * pageSize, filteredTemplates.length);

const clearAllFilters = () => {
  const form = document.getElementById("searchTemplates") as HTMLFormElement;

  if (form) {
    form.reset();
  }

  setSearchInput("");

  setSearchCriteria({
    pageNumber: 1,
    searchTerm: "",
    top: 99999,
    includeFacets: true,
    countOnly: false,
    currentPage: 1,
    fundingStreams: [],
    fundingPeriods: [],
    statuses: [],
  });

  setFundingStreamFacets(allFundingStreamFacets);
  setFundingPeriodFacets(allFundingPeriodFacets);

  setCurrentPage(1);
};

  return (
    <Main location={Section.Templates}>
      <div className="govuk-width-container">
        <BackLink />

        <PermissionStatus requiredPermissions={missingPermissions} hidden={isLoadingTemplateSearchResults} />

        <MultipleErrorSummary errors={errors} />

        {isReadOnly && (
          <div className="govuk-notification-banner govuk-notification-banner--blue govuk-!-margin-bottom-6">
            <div className="govuk-notification-banner__content">
              <h2 className="govuk-notification-banner__heading">You have read-only access to this page.</h2>

              <p className="govuk-body">
                <SafeLink to="/Permissions" className="govuk-link">
                  View your permission
                </SafeLink>
              </p>
            </div>
          </div>
        )}

        <h1 className="govuk-heading-l govuk-!-margin-bottom-4 govuk-!-margin-top-7">
          {isReadOnly ? "Templates" : "Manage templates"}
        </h1>

        <h2 id="title-caption" className="govuk-caption-m govuk-!-margin-top-3">
          {isReadOnly
            ? "View existing funding templates."
            : "Create a funding template, view existing templates and edit funding lines."}
        </h2>

        {canCreateTemplate && (
          <div className="govuk-grid-row govuk-!-margin-bottom-6">
            <div className="govuk-grid-column-one-third">
              <SafeLink
                to="/Templates/Create"
                id="create-template-link"
                data-testid="create-template-link"
                className="govuk-button govuk-button--primary"
                data-module="govuk-button"
              >
                Create a template
              </SafeLink>
            </div>
          </div>
        )}

        <div className="govuk-form-group">
          <label className="govuk-label govuk-heading-s" htmlFor="template-search">
            Find a template to view or edit
          </label>

       <div className="govuk-button-group">
  <input
    id="template-search"
    className="govuk-input govuk-!-width-one-half"
    type="text"
    value={searchInput}
    onChange={(e) => {
      const value = e.target.value;

      setSearchInput(value);
    }}
  />

    <button
    type="button"
    className="govuk-button govuk-button--Blue govuk-!-margin-right-3 govuk-!-margin-left-1"
    onClick={() => filterBySearchTerm(searchInput)}
  >
    Search
  </button>

  <button
    type="button"
    className="govuk-button govuk-button--secondary"
    onClick={() => setShowFilters(!showFilters)}
  >
    {showFilters ? "Hide filters" : "Show filters"}
  </button>
</div>
        </div>

        <div className="govuk-grid-row">
          {showFilters && (
            <div className="govuk-grid-column-one-third">
              <SearchSidebar formId="searchTemplates">
                <div className="govuk-!-padding-2 filter-title-background">
                  <h2 className="govuk-heading-m govuk-!-margin-0">Filters</h2>
                </div>

                <SearchFilterSelectionPanel
                  title="Selected filters"
                  handleClearSearch={clearAllFilters}
                  selectedFundingStreamFilters={searchCriteria.fundingStreams}
                  selectedFundingPeriodFilters={searchCriteria.fundingPeriods}
                  selectedStatusFilters={searchCriteria.statuses}
                  handleRemoveFundingStreamFilter={removeFundingStreamFilter}
                  handleRemoveFundingPeriodFilter={removeFundingPeriodFilter}
                  handleRemoveStatusFilter={removeStatusFilter}
                />

                <SearchFiltersOuterContainer
                  expandAllFilters={expandAllFilters}
                  collapseAllFilters={collapseAllFilters}
                  allExpanded={isTemplateExpanded}
                  allCollapsed={!isTemplateExpanded}
                >
                  <SearchFilterContainer>
                    <SearchFilterSection
                      title="Funding streams"
                      facets={fundingStreamFacets}
                      isExpanded={isFundingStreamExpanded}
                      toggleExpanded={toggleFundingStreamExpanded}
                      addFilter={addFundingStreamFilter}
                      removeFilter={removeFundingStreamFilter}
                      searchForFilter={filterByFundingStreams}
                      selectedFilters={searchCriteria.fundingStreams}
                    />

                    <SearchFilterSection
                      title="Funding periods"
                      facets={fundingPeriodFacets}
                      isExpanded={isFundingPeriodExpanded}
                      toggleExpanded={toggleFundingPeriodExpanded}
                      addFilter={addFundingPeriodFilter}
                      removeFilter={removeFundingPeriodFilter}
                      searchForFilter={filterByFundingPeriods}
                      selectedFilters={searchCriteria.fundingPeriods}
                    />

                    <SearchFilterSection
                      title="Status"
                      facets={statusFacets}
                      isExpanded={isStatusExpanded}
                      toggleExpanded={toggleStatusExpanded}
                      addFilter={addStatusFilter}
                      removeFilter={removeStatusFilter}
                      selectedFilters={searchCriteria.statuses}
                    />
                  </SearchFilterContainer>
                </SearchFiltersOuterContainer>
              </SearchSidebar>
            </div>
          )}

          <div className={showFilters ? "govuk-grid-column-two-thirds" : "govuk-grid-column-full"}>
            {isLoadingTemplateSearchResults && (
              <LoadingStatus
                title="Loading templates list"
                description="Please wait whilst the templates list is loading"
              />
            )}

            {!!filteredTemplates.length && (
              <>
                <h3 className="govuk-heading-m">Template list</h3>

                <table className="govuk-table" id="templates-table" data-testid="template-results">
                  <thead className="govuk-table__head">
                    <tr className="govuk-table__row">
                      <th className="govuk-table__header">Name</th>

                      <th className="govuk-table__header">Last updated on</th>

                      <th className="govuk-table__header">Last updated by</th>

                      <th className="govuk-table__header">Version</th>

                      <th className="govuk-table__header">Status</th>
                    </tr>
                  </thead>

                  <tbody className="govuk-table__body">
                    {pagedTemplates.map((template) => (
                      <tr
                        key={template.id}
                        className="govuk-table__row"
                        data-testid={`template-result-${template.id}`}
                      >
                        <th className="govuk-table__header">
                          <TextLink
                            handleOnClick={(e) => handleTemplateLinkClick(e as MouseEvent, template.id)}
                          >
                            {template.name}
                          </TextLink>
                        </th>

                        <td className="govuk-table__cell">
                          <DateTimeFormatter date={template.lastUpdatedDate} />
                        </td>

                        <td className="govuk-table__cell">{template.lastUpdatedAuthorName}</td>

                        <td className="govuk-table__cell">
                          {template.currentMajorVersion}.{template.currentMinorVersion}
                        </td>

                        <td className="govuk-table__cell">
                          {template.status === TemplateStatus.Draft && (
                            <strong className="govuk-tag govuk-tag--grey">Draft</strong>
                          )}

                          {template.status === TemplateStatus.Published && (
                            <strong className="govuk-tag govuk-tag--green">Published</strong>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            {filteredTemplates.length === 0 && <p className="govuk-body">Showing 0 results</p>}
            {filteredTemplates.length > pageSize && (
              <>
                <Pagination
                  currentPage={currentPage}
                  lastPage={Math.ceil(filteredTemplates.length / pageSize)}
                  callback={setPagination}
                />

                <p className="govuk-body">
                  Showing {startItem} to {endItem} of {filteredTemplates.length} results
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </Main>
  );
};
