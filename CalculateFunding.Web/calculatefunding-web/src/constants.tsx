const WARNINGMESSAGECONSTANTS = {
     CalculationsAffectedWarningMessage : 
    `You can proceed with the schema upgrade even if there are removed fields in the 
    latest version of the data schema but you'll have to fix the calculations which are affected
    by the removed fields.`,

     noFieldsRemovedWarningMessage :
    `There are no fields removed between the current and the latest version of the data schema.`,

    removedCalculationsMessage: 
    `The fields that have been removed between the current 
    and latest versions of the data schema have now been refreshed and no errors have been detected. 
    You can continue updating the data schema.`,

    CalculationsAffectedErrorMessage: 
    `Existing calculations are affected by the fields removed in the latest data schema version.
    Please revisit the calculation template, rectify the errors and update the data set again.`
    }
    
    Object.freeze(WARNINGMESSAGECONSTANTS)

    export default WARNINGMESSAGECONSTANTS;