import { createContext } from 'react';

/** True while the panel's page is kept but not shown: the session ended and
 *  the gate asks for the password. Dialogs are drawn outside the page, so
 *  they read it to hide with it. */
export const PanelHidden = createContext(false);
