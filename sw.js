(function () {
  "use strict";

  var VERSION = "1.0.0-f1476e24";
  var CACHE_NAME = "babyspace-shell-" + VERSION;
  var PRECACHE = ["./","index.html","app.6f366f0637.css","app.09db3b9268.js","assets/field-illustration.jpg?v=1.0.0-f1476e24","assets/fonts/GUST-FONT-LICENSE.txt?v=1.0.0-f1476e24","assets/fonts/OFL-NotoSerifSC.txt?v=1.0.0-f1476e24","assets/fonts/noto-serif-sc-500.woff2?v=1.0.0-f1476e24","assets/fonts/noto-serif-sc-700.woff2?v=1.0.0-f1476e24","assets/fonts/texgyrepagella-bold.otf?v=1.0.0-f1476e24","assets/fonts/texgyrepagella-regular.otf?v=1.0.0-f1476e24","assets/icons/apple-touch-icon-152.png?v=1.0.0-f1476e24","assets/icons/apple-touch-icon-167.png?v=1.0.0-f1476e24","assets/icons/apple-touch-icon-180.png?v=1.0.0-f1476e24","assets/icons/favicon-32.png?v=1.0.0-f1476e24","assets/icons/icon-192.png?v=1.0.0-f1476e24","assets/icons/icon-512.png?v=1.0.0-f1476e24","assets/icons/icon-maskable-512.png?v=1.0.0-f1476e24","assets/weather/fog.jpg?v=1.0.0-f1476e24","assets/weather/overcast.jpg?v=1.0.0-f1476e24","assets/weather/partly.jpg?v=1.0.0-f1476e24","assets/weather/rain.jpg?v=1.0.0-f1476e24","assets/weather/snow.jpg?v=1.0.0-f1476e24","assets/weather/storm.jpg?v=1.0.0-f1476e24","assets/weather/sun.jpg?v=1.0.0-f1476e24","manifest.webmanifest"];
  var CACHE_PREFIX = "babyspace-shell-";

  function scopeUrl(path) {
    return new URL(path, self.registration.scope).href;
  }

  function precacheUrls() {
    var urls = [];
    var index;
    for (index = 0; index < PRECACHE.length; index += 1) {
      urls.push(scopeUrl(PRECACHE[index]));
    }
    return urls;
  }

  self.addEventListener("install", function (event) {
    event.waitUntil(
      caches.open(CACHE_NAME).then(function (cache) {
        return cache.addAll(precacheUrls());
      }).then(function () {
        return self.skipWaiting();
      })
    );
  });

  self.addEventListener("activate", function (event) {
    event.waitUntil(
      caches.keys().then(function (keys) {
        var removals = [];
        var index;
        for (index = 0; index < keys.length; index += 1) {
          var key = keys[index];
          if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME) {
            removals.push(caches.delete(key));
          }
        }
        return Promise.all(removals);
      }).then(function () {
        return self.clients.claim();
      })
    );
  });

  function cachedIndex() {
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(scopeUrl("index.html")).then(function (response) {
        if (response) {
          return response;
        }
        return cache.match(scopeUrl("./"));
      });
    }).then(function (response) {
      if (response) {
        return response;
      }
      return new Response("Babyspace is offline", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    });
  }

  function networkFirstNavigation(request) {
    return fetch(request).then(function (response) {
      if (response && response.ok) {
        return response;
      }
      return cachedIndex();
    }, function () {
      return cachedIndex();
    });
  }

  function cacheFirst(request) {
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(request).then(function (cached) {
        if (cached) {
          return cached;
        }
        return fetch(request);
      });
    });
  }

  self.addEventListener("fetch", function (event) {
    var request = event.request;
    if (request.method !== "GET") {
      return;
    }
    var url;
    try {
      url = new URL(request.url);
    } catch (error) {
      return;
    }
    if (url.origin !== self.location.origin) {
      return;
    }
    var scope = new URL(self.registration.scope);
    if (url.pathname.indexOf(scope.pathname) !== 0) {
      return;
    }
    var swPath = new URL("sw.js", self.registration.scope).pathname;
    var versionPath = new URL("version.json", self.registration.scope).pathname;
    if (url.pathname === swPath || url.pathname === versionPath) {
      return;
    }
    var accept = request.headers && request.headers.get ? (request.headers.get("accept") || "") : "";
    if (request.mode === "navigate" || accept.indexOf("text/html") >= 0) {
      event.respondWith(networkFirstNavigation(request));
      return;
    }
    event.respondWith(cacheFirst(request));
  });
})();
