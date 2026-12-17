import packageConfig from '@null-it/eslint-config/package';
import { defineConfig } from 'eslint/config';

export default defineConfig(packageConfig, {
  languageOptions: {
    parserOptions: {
      projectService: true,
      allowDefaultProject: true,
    },
  },
});
