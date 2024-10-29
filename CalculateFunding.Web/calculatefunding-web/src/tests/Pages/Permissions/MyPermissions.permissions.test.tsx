import { screen, within, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { buildPermissions } from "../../fakes/testFactories";
import * as MyPermissionsTests from "./MyPermissions.shared";

describe("when permissions defined and user has one permission enabled", () => {
  beforeEach(() => {
    MyPermissionsTests.hasAdminUser();
    const permissions = [
      buildPermissions({
        fundingStreamId: "DSG",
        fundingStreamName: "Direct School Grant",
        setAllPermsEnabled: false,
        actions: [(p) => (p.canCreateSpecification = true)],
      }),
    ];
    MyPermissionsTests.useSelectorSpy.mockReturnValue(permissions);
    MyPermissionsTests.renderPage();
  });

  afterAll(() => {
    MyPermissionsTests.useSelectorSpy.mockClear();
  });

  it("renders funding stream selections", async () => {
    const combobox = await screen.findByRole("combobox", { name: /Select funding stream/i });
    expect(within(combobox).getByRole("option", { name: /Direct School Grant/ })).toBeInTheDocument();

    // Use act to wrap state-changing event
    await act(async () => {
      userEvent.selectOptions(combobox, "DSG");
    });

    // Wait for the heading to appear after the selection change
    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /You have these permissions for the Direct School Grant funding stream in the Calculate Funding Service/,
        })
      ).toBeInTheDocument();
    });

    // Now we locate the row and check the permissions
    const rowHeader = screen.getByRole("rowheader", { name: /Can create specifications/ });
    const row = rowHeader.closest("tr") as HTMLTableRowElement;
    
    // Ensure the correct cell for "Yes" is present
    expect(within(row).getByRole("cell", { name: /Yes/ })).toBeInTheDocument();

    const yesCells = screen.queryAllByRole("cell", { name: /Yes/ });
    expect(yesCells).toHaveLength(1);  // Assert there is only one "Yes" cell

    const noCells = screen.queryAllByRole("cell", { name: /No/ });
    expect(noCells.length).toBeGreaterThanOrEqual(1); // There should be at least one "No" cell
  });
});

//  it("admin username is not rendered", async () => {
//       const { getAdminUsersForFundingStream } = require("../../../services/userService");
//       const combobox = screen.getByRole("combobox", { name: /Select funding stream/i });
//       expect(within(combobox).getByRole("option", { name: /Direct School Grant/ })).toBeInTheDocument();

//       userEvent.selectOptions(combobox, "DSG");

//       expect(getAdminUsersForFundingStream).toBeCalled();

//       await waitFor(() => expect(screen.queryByText("Admin User")).not.toBeInTheDocument());
//     });