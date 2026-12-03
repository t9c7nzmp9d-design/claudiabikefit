import { render } from 'preact';
import { App } from './ui/App';
import './ui/styles.css';
import { neuLaden } from './ui/store';

neuLaden().catch((e) => console.error(e));
render(<App />, document.getElementById('app')!);
