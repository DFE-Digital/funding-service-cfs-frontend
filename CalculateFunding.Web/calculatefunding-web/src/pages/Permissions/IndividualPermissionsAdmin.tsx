import { AxiosError } from "axios";
import { equals } from "ramda";
import React, { MouseEvent, useEffect, useMemo, useState } from "react";
import { useQuery } from "react-query";
import { useSelector } from "react-redux";

import { AutoComplete } from "../../components/AutoComplete";
import { BackLink } from "../../components/BackLink";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import { LoadingFieldStatus } from "../../components/LoadingFieldStatus";
import { Main } from "../../components/Main";
import { MultipleErrorSummary } from "../../components/MultipleErrorSummary";
import { Title } from "../../components/Title";
import { WarningText } from "../../components/WarningText";
import { convertToSlug } from "../../helpers/stringHelper";
import { milliseconds } from "../../helpers/TimeInMs";
import { applyPermission, getEnabledPermissions } from "../../hooks/Permissions/useFundingStreamPermissions";
import { useConfirmLeavePage } from "../../hooks/useConfirmLeavePage";
import { useErrors } from "../../hooks/useErrors";
import { IStoreState } from "../../reducers/rootReducer";
import * as userService from "../../services/userService";
import { buildPermissions } from "../../tests/fakes/testFactories";
import { FundingStreamPermissions } from "../../types/FundingStreamPermissions";
import { Permission, PermissionsCategories } from "../../types/Permission";
import { Section } from "../../types/Sections";
import { UserSearchResult, UserSearchResultItem } from "../../types/Users/UserSearchResult";
import { FundingStream } from "../../types/viewFundingTypes";

export function IndividualPermissionsAdmin(): JSX.Element {
  const pageTitle = (document.title = "View or change a user’s permissions");
  const myPermissions: FundingStreamPermissions[] = useSelector(
    (state: IStoreState) => state.userState.fundingStreamPermissions
  );
  const fundingStreamsForAdmin: FundingStream[] = useMemo(
    () =>
      myPermissions &&
      myPermissions
        .filter((fs) => fs.canAdministerFundingStream)
        .map(
          (fs) =>
            ({
              id: fs.fundingStreamId,
              name: fs.fundingStreamName,
            } as FundingStream)
        ),
    [myPermissions]
  );

  const { errors, addError, clearErrorMessages } = useErrors();
  const { data: usersSearchResult } = useQuery<UserSearchResult, AxiosError>(
    "users",
    async () => (await userService.findUsers("")).data,
    {
      refetchOnWindowFocus: false,
      enabled: fundingStreamsForAdmin?.length > 0,
      cacheTime: milliseconds.ThreeMinutes,
      staleTime: milliseconds.ThreeMinutes,
      onError: (err: any) =>
        addError({
          error: err,
          description: "Could not load user search",
          suggestion: "Please try again later",
        }),
    }
  );
  const permissionsToShow: Permission[] = useMemo(() => {
    const allPerms: Permission[] = Object.values(Permission).map((x) => x.toString()) as Permission[];
    return allPerms.sort((a, b) => a.localeCompare(b));
  }, []);
  const users: string[] = useMemo(
    () =>
      !usersSearchResult?.users
        ? []
        : usersSearchResult.users.sort((a: { name: string; }, b: { name: string; }) => a.name.localeCompare(b.name)).map((u: { name: any; }) => u.name),
    [usersSearchResult]
  );
  const [isLoadingUserPermissions, setIsLoadingUserPermissions] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const [notification, setNotification] = useState<any | undefined>();
  const [user, setUser] = useState<UserSearchResultItem>();
  const [selectedFundingStream, setSelectedFundingStream] = useState<FundingStream>();
  const [selectedUserFundingStreamPermissions, setSelectedUserFundingStreamPermissions] =
    useState<FundingStreamPermissions>();
  const [originalPermissions, setOriginalPermissions] = useState<Permission[]>();
  const [editedPermissions, setEditedPermissions] = useState<Permission[]>();
  const parentPermissions: string[] = [Permission.CanReleaseFunding.toString()];
  const childPermissions: string[] = [Permission.CanReleaseFundingForStatement.toString(), Permission.CanReleaseFundingForPaymentOrContract.toString()];
  const parentChildPermissions = [
    { parent: Permission.CanReleaseFunding.toString(), child:[Permission.CanReleaseFundingForStatement.toString(), Permission.CanReleaseFundingForPaymentOrContract.toString()] }
  ];
  useConfirmLeavePage(!equals(originalPermissions, editedPermissions));

  const onUserSelected = (name: string) => {
    clearErrorMessages();
    setNotification(undefined);
    setUser(undefined);
    setEditedPermissions(undefined);
    setOriginalPermissions(undefined);
    if (!usersSearchResult?.users) return;

    const match = usersSearchResult.users.find((x: { name: string; }) => x.name === name);
    setUser(match);
  };

 const onFundingStreamSelect = (name: string) => {
    clearErrorMessages();
    setNotification(undefined);
    setSelectedFundingStream(undefined);
    setEditedPermissions(undefined);
    setOriginalPermissions(undefined);
    if (!fundingStreamsForAdmin) return;

    const match = fundingStreamsForAdmin.sort((a, b) => a.name.localeCompare(b.name)).find((fs) => fs.name === name);
    setSelectedFundingStream(match);
};

  const userError = errors.find(e => e.fieldName === "user-select");
  const fundingStreamError = errors.find(e => e.fieldName === "fundingStream");

  const onSubmitCriteria = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearErrorMessages();
    setNotification(undefined);

  let hasError = false;

    if (!user) {
      addError({ error: "Select a user", fieldName: "user-select" });
      hasError = true;
    }

    if (!selectedFundingStream) {
      addError({ error: "Select a funding stream", fieldName: "fundingStream" });
      hasError = true;
    }

    if (hasError) {
      setEditedPermissions(undefined);
      setOriginalPermissions(undefined);
      return;
    }
    try {
      setIsLoadingUserPermissions(true);
      if(user && selectedFundingStream){
      const response = await userService.getOtherUsersPermissionsForFundingStream(
        user.id,
        selectedFundingStream.id
      );
      const permissions = response.data;
      setSelectedUserFundingStreamPermissions(permissions);
      const enabledPermissions: Permission[] = getEnabledPermissions(permissions);
      setEditedPermissions(enabledPermissions);
      setOriginalPermissions(enabledPermissions)};
    } catch (e: any) {
      addError({ error: e, description: "Error while fetching user's permissions" });
      setEditedPermissions(undefined);
      setOriginalPermissions(undefined);
    } finally {
      setIsLoadingUserPermissions(false);
    }
  };
  
  const onChangePermission = (e: React.ChangeEvent<HTMLInputElement>) => {
    clearErrorMessages();
    setNotification(undefined);
    if (!editedPermissions || !selectedUserFundingStreamPermissions) return;    
    
    const permissionName = e.target.value;
    const permission: Permission | undefined = permissionsToShow.find((p) => p.toString() == permissionName);
    if (!permission) return;

    const enabledBefore = editedPermissions.includes(permission);

    if(parentPermissions.includes(permissionName))
    {
      handleParentPermission(permission, editedPermissions, selectedUserFundingStreamPermissions, enabledBefore);
    }
    else if (childPermissions.includes(permissionName))
    {
      handleChildPermission(permission, editedPermissions, selectedUserFundingStreamPermissions, enabledBefore);
    }
    else {    
      if (enabledBefore) {
        setEditedPermissions(editedPermissions.filter((p) => p !== permission));
      } else {
        setEditedPermissions([...editedPermissions, permission]);
      }
      selectedApplyPermission(selectedUserFundingStreamPermissions, permission, !enabledBefore);      
    }    
  };

  const handleParentPermission = (permission: Permission, editedPermissions: Permission[], userFundingStreamPermissions: FundingStreamPermissions, enabledBefore: boolean) => {
    const childPermissions: string[] | undefined  =  parentChildPermissions.find((p) => p.parent == permission.toString())?.child;
    if(childPermissions)
    {
        const newPermissions:Permission[] = editedPermissions;
        childPermissions.push(permission.toString());
        childPermissions.forEach((per) => {
          const childPermission: Permission | undefined = permissionsToShow.find((p) => p.toString() == per);
          if(childPermission){
            newPermissions.push(childPermission);
            selectedApplyPermission(userFundingStreamPermissions, childPermission, !enabledBefore);  
          }
        });
        if (enabledBefore) { 
          setEditedPermissions(editedPermissions.filter((p) => childPermissions.indexOf(p) === -1));            
        } else {
          setEditedPermissions(editedPermissions.concat(newPermissions));   
        }        
    }
  };

  const handleChildPermission = (permission: Permission, editedPermissions: Permission[], userFundingStreamPermissions: FundingStreamPermissions, enabledBefore: boolean) => {
    const parentPermission: string | undefined =  parentChildPermissions.find((p) => p.child.includes(permission.toString()))?.parent;
    const childPermissions: string[] | undefined  =  parentChildPermissions.find((p) => p.parent == parentPermission)?.child;
    if(parentPermission && childPermissions)
    {
      const parPermission: Permission | undefined = permissionsToShow.find((p) => p.toString() == parentPermission);
      if (!parPermission) return;
      if (enabledBefore) {        
        let atLeastOneEnabled = false;
        childPermissions.forEach((per) => {
          const childPermission: Permission | undefined = permissionsToShow.find((p) => p.toString() == per);
          if (!childPermission) return;
          if(childPermission != permission && editedPermissions.includes(childPermission)){          
            atLeastOneEnabled = true;
          }
        });
        if(!atLeastOneEnabled)
        {
          setEditedPermissions(editedPermissions.filter((p) => p !== permission && p !== parPermission)); 
          //Parent Permission
          selectedApplyPermission(userFundingStreamPermissions, parPermission, !enabledBefore);   
        }
        else{
          setEditedPermissions(editedPermissions.filter((p) => p !== permission)); 
        }
      }  
      else{
        const newPermissions:Permission[] = editedPermissions;
        newPermissions.push(permission);
        newPermissions.push(parPermission);
        setEditedPermissions(editedPermissions.concat(newPermissions));   
        //Parent Permission
        selectedApplyPermission(userFundingStreamPermissions, parPermission, !enabledBefore);          
      }
      selectedApplyPermission(userFundingStreamPermissions, permission, !enabledBefore);     
    }
  };

 

  const selectedApplyPermission = (userFundingStreamPermissions: FundingStreamPermissions, permission: Permission, checked: boolean) => {
    const updated = applyPermission(userFundingStreamPermissions, permission, checked);
    setSelectedUserFundingStreamPermissions(updated);
  };

  const onRemoveUserPermissions = async () => {
    clearErrorMessages();
    setNotification(undefined);
    if (isSaving || isRemoving || !user || !selectedFundingStream) return;

    ConfirmationModal(
      <div className="govuk-row govuk-!-width-full">
        Are you sure you want to remove all user permissions for {user.name}
        and delete them from the {selectedFundingStream.name} funding stream?
      </div>,
      removeUserPermissions,
      "Yes, remove user permissions",
      "No, stay on this page"
    );
  };

  const removeUserPermissions = async () => {
    if (isSaving || isRemoving || !user || !selectedFundingStream) return;

    setIsRemoving(true);

    try {
      await userService.removeOtherUserFromFundingStream(user.id, selectedFundingStream.id);
      setOriginalPermissions([]);
      setEditedPermissions([]);
      setSelectedUserFundingStreamPermissions(
        buildPermissions({
          fundingStreamId: selectedFundingStream.id,
          fundingStreamName: selectedFundingStream.name,
          setAllPermsEnabled: false,
        })
      );
      setNotification(
        <>
          Removed <span id="user">{user.name}</span> from {selectedFundingStream.name} funding stream
        </>
      );
      resetForm();
    } catch (e: any) {
      addError({ error: e, description: "Error removing user's permissions, try again" });
    } finally {
      setIsRemoving(false);
    }
    window.scrollTo(0, 0);
  };

  const onCancelEdit = (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
    !!event && event.preventDefault();
    clearErrorMessages();
    setNotification(undefined);

    if (!equals(originalPermissions, editedPermissions)) {
      ConfirmationModal(
        <div className="govuk-row govuk-!-width-full">
          Are you sure you want to leave without saving your changes?
        </div>,
        resetForm,
        "Leave this page",
        "Stay on this page"
      );
    } else {
      resetForm();
    }
  };

  const resetForm = () => {
    setUser(undefined);
    setSelectedFundingStream(undefined);
    setEditedPermissions(undefined);
    setSelectedUserFundingStreamPermissions(undefined);
  };

  const onSaveUserPermissions = async () => {
    clearErrorMessages();

    if (
      isSaving ||
      isRemoving ||
      !user ||
      !selectedFundingStream ||
      !editedPermissions ||
      !selectedUserFundingStreamPermissions
    )
      return;

    setIsSaving(true);

    try {
      const response = await userService.updateOtherUsersPermissionsForFundingStream(
        selectedUserFundingStreamPermissions
      );

      const permissions = response.data;
      setSelectedUserFundingStreamPermissions(permissions);
      const enabledPermissions: Permission[] = getEnabledPermissions(permissions);
      setEditedPermissions(enabledPermissions);
      setOriginalPermissions(enabledPermissions);
      setNotification(
      <div className="govuk-notification-banner govuk-notification-banner--success" role="alert"
        aria-labelledby="govuk-notification-banner-title"
        data-module="govuk-notification-banner">
        <div className="govuk-notification-banner__header">
          <h2 className="govuk-notification-banner__title" id="govuk-notification-banner-title">
            Success
          </h2>
        </div>  
        <div className="govuk-notification-banner__content">
          <h2 className="govuk-heading-m">
           You have saved {user.name}’s permissions for the {selectedFundingStream.name} funding stream
          </h2>             
        </div>
      </div>
      );
    } catch (e: any) {
      addError({ error: e, description: "Error saving changes, try again" });
    } finally {
      setIsSaving(false);
    }
    window.scrollTo(0, 0);
  };

  const UserPermissionDisplay = (props: {
    permission: Permission;
    enabledPermissions: Permission[] | undefined;
  }) => {
    const permissionTitle = props.permission.toString();
    const slug = convertToSlug(permissionTitle);
    const words = permissionTitle.split(" ");

    let boldCount = 1;

    switch (props.permission) {
      case Permission.CanUploadDataSourceFiles:
        boldCount = 3;
        break;
    }

    const boldWords = words.slice(0, boldCount).join(" ");
    const restWords = words.slice(boldCount).join(" ");
      return (
        <div className="govuk-checkboxes govuk-checkboxes--small">
          <div className={"govuk-checkboxes__item"}>
            <input
              className="govuk-checkboxes__input"
              id={slug}
              name={slug}
              type="checkbox"
              defaultChecked={props.enabledPermissions?.includes(props.permission)}
              onChange={onChangePermission}
              value={permissionTitle}
              title={permissionTitle}
              aria-describedby={`permissions-hint-${slug}`}
            />
            <label className="govuk-label govuk-checkboxes__label" htmlFor={`permissions-hint-${slug}`}>
                <strong>{boldWords}</strong> {restWords}
            </label>
          </div>
        </div>
      );
  };

  return (
    <Main location={Section.Home}>
      <BackLink />
      <MultipleErrorSummary errors={errors} />

      {!selectedUserFundingStreamPermissions && (
        <Title
          title={pageTitle}
          includeBackLink={false}
        />
      )}
      {!!selectedUserFundingStreamPermissions && (
        <div className="govuk-grid-row">
          <div className="govuk-grid-column-full">
            <BackLink handleOnClick={onCancelEdit} />
          </div>
        </div>
      )}

      {notification && <>{notification}</>}

      {fundingStreamsForAdmin?.length === 0 && (
        <WarningText text="You don't have any admin permissions" className="govuk-!-margin-top-4" />
      )}
      {!selectedUserFundingStreamPermissions && fundingStreamsForAdmin.length > 0 && (
        <section id="select-user-and-funding-stream" className="govuk-grid-row govuk-!-margin-top-2">
          <div className="govuk-grid-column-full">
            <form id="criteria-form" onSubmit={onSubmitCriteria}>
              <fieldset className="govuk-fieldset">
                <div className={`govuk-form-group ${
                  errors.filter((e) => e.fieldName === "user-select").length > 0
                    ? "govuk-form-group--error"
                    : ""
                }`}>
                  <label className="govuk-label " id="user-permissions" htmlFor="user-select">
                    <h2>Select a user</h2>
                  </label>
              {userError && (
                <p id="user-select-error" className="govuk-error-message">
                  <span className="govuk-visually-hidden">Error:</span>
                  {userError.message || "Select a user to continue"}
                </p>
              )}
                  <div id="user-select" className="govuk-hint">
                    Start typing to select from a list of current CFS users.
                  </div>
                  <div id="user-select" className="autocomplete-wrapper">
                    {users ? (
                      <AutoComplete suggestions={users} callback={onUserSelected} />
                    ) : (
                      <LoadingFieldStatus title="Loading..." />
                    )}
                  </div>
                </div>
                <div className={`govuk-form-group ${
                  errors.filter((e) => e.fieldName === "fundingStream").length > 0
                    ? "govuk-form-group--error"
                    : ""
                }`}>
                  <label className="govuk-label" htmlFor="fundingStream">
                    <h2>Select funding stream</h2>
                  </label>
                  {fundingStreamError && (
                    <p id="user-select-error" className="govuk-error-message">
                      <span className="govuk-visually-hidden">Error:</span>
                      {fundingStreamError.message || "Select a funding stream to continue"}
                    </p>
                  )}
                  <div id="fundingStream" className="govuk-hint">
                    Start typing to select a funding stream you administer.
                  </div>
                  {fundingStreamsForAdmin ? (
                    <AutoComplete
                      suggestions={fundingStreamsForAdmin.map(fs => fs.name)}
                      callback={onFundingStreamSelect}
                    />) : (
                    <LoadingFieldStatus title="Loading..." />
                  )}
                </div>
                <button type="submit" className="govuk-button govuk-!-margin-right-1">
                  {isLoadingUserPermissions ? (
                    <>
                      <span className="loader loader-small" role="alert" aria-live="assertive" /> Loading...
                    </>
                  ) : (
                    "Go to permissions"
                  )}
                </button>
              </fieldset>
            </form>
          </div>
        </section>
      )}
      {/* this is needs a new page */}
      {selectedUserFundingStreamPermissions && (
        <section>
          <div className="govuk-grid-row govuk-!-margin-top-5">
            <div className="govuk-grid-column-full">
              <div className="govuk-form-group">
                <fieldset className="govuk-fieldset" aria-describedby="funding-stream-permissions-hint">
                  <legend className="govuk-fieldset__legend govuk-fieldset__legend--l">
                    <h1 className="govuk-fieldset__heading">{user?.name} - {selectedFundingStream?.name} funding
                    stream</h1>
                  </legend>
                  {Object.keys(PermissionsCategories).map((categoryName, idx) => (
                    <div key={idx} className="govuk-form-group">
                      <fieldset
                        className="govuk-fieldset govuk-!-margin-bottom-6"
                        aria-describedby="permissions-category-hint"
                      >
                        <legend
                          id="permissions-category-hint"
                          className="govuk-fieldset__legend govuk-fieldset__legend--m"
                        >
                          {categoryName}
                        </legend>
                        {PermissionsCategories[categoryName].map((p) => (
                          <UserPermissionDisplay
                            key={p.toString()}
                            permission={p}
                            enabledPermissions={editedPermissions}
                          />
                        ))}
                      </fieldset>
                    </div>
                  ))}
                </fieldset>
              </div>
            </div>
          </div>
          <div className="govuk-grid-row">
            <div className="govuk-grid-columns-two-thirds">
              <button
                onClick={onSaveUserPermissions}
                disabled={isSaving || isRemoving}
                className="govuk-button govuk-!-margin-right-1"
                data-module="govuk-button"
              >
                {isSaving ? (
                  <>
                    <span className="loader loader-small" role="alert" aria-live="assertive" /> Saving...
                  </>
                ) : (
                  "Save permissions"
                )}
              </button>
              <button
                onClick={onRemoveUserPermissions}
                className="govuk-button govuk-button--secondary govuk-!-margin-right-1"
              >
                Clear
              </button>
            </div>
          </div>
        </section>
      )}
    </Main>
  );
}
