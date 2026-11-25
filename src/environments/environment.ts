export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
  // Relatif : le proxy de `ng serve` (proxy.conf.json) redirige /api vers http://localhost:8080 → pas de CORS.
  chatApiUrl: '/api',
};
