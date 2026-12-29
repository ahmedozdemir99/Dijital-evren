import { installEzber } from './core/services/ezberLink';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

import {installTek} from './core/services/tekamulLink';
installTek();
installEzber();

createRoot(document.getElementById('root')!).render(<App />);
