// netlify/functions/fd-proxy.js
// Forwards requests to football-data.org from the server side (no CORS
// restriction applies server-to-server), and returns the JSON to the
// browser with permissive CORS headers so EdgeLine can read it.

exports.handler = async function (event) {
  const path = event.queryStringParameters && event.queryStringParameters.path;
  const headerToken = event.headers['x-auth-token'] || event.headers['X-Auth-Token'];
  const queryToken = event.queryStringParameters && event.queryStringParameters.token;
  const token = headerToken || queryToken; // query token is for manual browser testing only

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'X-Auth-Token, Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Content-Type': 'application/json'
  };

  // Handle the browser's preflight check
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }

  if (!path) {
    return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Missing "path" query parameter.' }) };
  }
  if (!token) {
    return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Missing X-Auth-Token header (or token= query param for manual testing).' }) };
  }

  try {
    const upstream = await fetch('https://api.football-data.org/v4' + path, {
      headers: { 'X-Auth-Token': token }
    });
    const data = await upstream.text(); // pass through as-is
    return {
      statusCode: upstream.status,
      headers: corsHeaders,
      body: data
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Proxy fetch failed: ' + err.message })
    };
  }
};
