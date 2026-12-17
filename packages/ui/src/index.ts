import type { App } from 'vue';
import { defaultUiConfig } from './lib/uiConfig';
import './style.css';
import type { UiConfig } from './types/UiConfig';

export * from './components/Application';
export * from './components/Buttons';
export * from './components/Display';
export * from './components/Form';
export * from './components/Images';
export * from './components/Layout';
export * from './components/Notifications';
export * from './components/Table';
export * from './components/Tooltips';
export type { HttpMethod } from './types/HttpMethod';
export type { LinkProps } from './types/LinkProps';
export type { ResolvedLink, UiConfig } from './types/UiConfig';

export default {
  install(app: App, config?: Partial<UiConfig>): void {
    const resolved: UiConfig = { ...defaultUiConfig, ...config };

    app.config.globalProperties.uiConfig = resolved;
    app.provide('uiConfig', resolved);
  },
};
