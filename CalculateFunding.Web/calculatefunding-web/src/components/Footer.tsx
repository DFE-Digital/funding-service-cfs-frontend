import * as React from "react";

import { CrownLogo } from "./CrownLogo";
import { useState, useEffect } from "react";

export const Footer = React.memo(() => {
  const [classModifier, setClassModifier] = useState<string>("");


  const windowLocation = window.location.href;

  useEffect(() => {
  if (windowLocation.includes("/accessibility")) {
    setClassModifier("--yellow")
  } else {
    setClassModifier("")
  }
}, [classModifier])

  return (
    <footer className="govuk-footer " role="contentinfo">
      <div className="govuk-width-container">
        <div className="govuk-footer__meta">
          <div className="govuk-footer__meta-item govuk-footer__meta-item--grow">
            <ul className="govuk-footer__inline-list govuk-!-margin-bottom-4">          
              <li className="govuk-footer__inline-list-item">
                <a className={`govuk-footer__link govuk-footer__link${classModifier}`} href="/app/accessibility">
                  Accessibility statement
                </a>
              </li>
              <li className="govuk-footer__inline-list-item">
                <a className={`govuk-footer__link govuk-footer__link${classModifier}`} href="/app/Cookies">
                  Cookies
                </a>
              </li>
            </ul>
        <CrownLogo />
        <span className="govuk-footer__licence-description">
          All content is available under the{" "}
          <a
            className="govuk-footer__link"
            href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
            rel="license"
          >
            Open Government Licence v3.0
          </a>
          , except where otherwise stated
        </span>
      </div>
        <div className="govuk-footer__meta-item">
          <a
            className="govuk-footer__link govuk-footer__copyright-logo"
            href="https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/crown-copyright/"
          >
            © Crown copyright
          </a>
        </div>
      </div>
    </div>
  </footer>
  );
});
