// Standalone demo entry: start the in-page server, then the regular app.
import { startDemoServer } from './server.js';

globalThis.FARHA_DEMO = true;
startDemoServer()
  .then((transport) => {
    globalThis.FARHA_TRANSPORT = transport;
    return import('../public/js/app.js');
  })
  .catch((e) => {
    console.error(e);
    document.getElementById('main').innerHTML =
      '<section class="container section narrow center"><h1>Démo indisponible</h1><p>Ce navigateur ne peut pas lancer la démo (WebAssembly ou stockage local désactivé).</p></section>';
  });
