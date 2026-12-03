import globals from 'globals';
export default [
 {ignores:['dist/**','test-results/**','playwright-report/**']},
 {files:['src/**/*.js'],languageOptions:{globals:globals.browser}},
 {files:['scripts/**/*.js','tests/**/*.js','*.config.js'],languageOptions:{globals:{...globals.node,...globals.browser}}},
 {files:['**/*.js'],rules:{'no-undef':'error','no-unused-vars':['error',{argsIgnorePattern:'^_'}],'no-unreachable':'error','no-dupe-keys':'error'}}
];

