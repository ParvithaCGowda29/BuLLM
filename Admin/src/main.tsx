import React from 'react';
import ReactDOM from 'react-dom/client';
import { Refine } from '@refinedev/core';
import { dataProvider } from './provider';
import {getSession,LOGIN_PATH,BASE} from './auth/session';
import {LoginPage} from './auth/LoginPage';
const root=()=>ReactDOM.createRoot(document.getElementById('root')!);
// Same sign-in gate as the Masters web: /login is public; everything else needs a session.
// App and its global stylesheet load only once signed in, so style.css never touches /login.
if(location.pathname===LOGIN_PATH){if(getSession())location.replace(BASE?BASE+'/':'/');else root().render(<React.StrictMode><LoginPage/></React.StrictMode>)}
else if(!getSession())location.replace(LOGIN_PATH+location.search);
else Promise.all([import('./App'),import('./style.css'),import('./admin')]).then(([{default:App},,{ADMIN_SHEETS}])=>root().render(
 <React.StrictMode><Refine dataProvider={dataProvider} resources={ADMIN_SHEETS.map(s=>({name:s.name}))} options={{disableTelemetry:true}}><App/></Refine></React.StrictMode>
));
