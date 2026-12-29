import packageConfig from '@null-it-org/eslint-config/package';
import { defineConfig } from 'eslint/config';

export default defineConfig(packageConfig, {
  languageOptions: {
    parserOptions: {
      projectService: true,
      allowDefaultProject: true,
    },
  },
});
