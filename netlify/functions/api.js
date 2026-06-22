const ejs = require('ejs'); // Force Netlify bundler to package EJS
const serverless = require('serverless-http');
const app = require('../../server');

module.exports.handler = serverless(app);
