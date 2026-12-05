import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/martian-mono/wght.css';
import './styles/global.css';
import { mount } from 'svelte';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app');

export default mount(App, { target });
