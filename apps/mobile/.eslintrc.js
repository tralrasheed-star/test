module.exports = {
  root: true,
  extends: ['universe/native', 'universe/shared/typescript-analysis'],
  ignorePatterns: ['build/'],
  rules: {
    'react-hooks/exhaustive-deps': 'warn'
  }
};
