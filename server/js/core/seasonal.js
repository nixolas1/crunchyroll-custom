// Public metadata only. Crunchyroll series IDs open the normal in-app details page.
window.seasonal = {
  pending: null,
  cached: null,

  period: function (date) {
    var name = ["Winter", "Spring", "Summer", "Fall"][Math.floor(date.getMonth() / 3)];
    return { name: name, year: date.getFullYear(), key: name + " " + date.getFullYear() };
  },

  load: function (period) {
    if (seasonal.pending && seasonal.pending.key === period.key) return seasonal.pending.promise;
    var query = `query Season($season:MediaSeason!,$year:Int!,$page:Int!){
      Page(page:$page,perPage:50){pageInfo{hasNextPage}
        media(type:ANIME,format_in:[TV,TV_SHORT,ONA],countryOfOrigin:JP,isAdult:false,
          season:$season,seasonYear:$year,status_in:[RELEASING,FINISHED],sort:POPULARITY_DESC){
          title{english romaji} description coverImage{large} bannerImage genres externalLinks{url}
          relations{edges{relationType node{type format}}}
        }
      }
    }`;
    var entries = new Map();
    function page(number) {
      return search.anilist(query, {season: period.name.toUpperCase(), year: period.year, page: number}).then(function (data) {
        data.Page.media.forEach(function (media) {
          var card = search.cardFromMedia(media);
          if (!card) return;
          var returning = media.relations.edges.some(function (edge) {
            return edge.relationType === "PREQUEL" && edge.node && edge.node.type === "ANIME" &&
              ["TV", "TV_SHORT", "ONA"].includes(edge.node.format);
          });
          var prior = entries.get(card.id);
          if (!prior || (returning && !prior.returning)) entries.set(card.id, {card: card, returning: returning});
        });
        if (data.Page.pageInfo.hasNextPage) return page(number + 1);
        var rows = [
          { title: "Premiered this season · " + period.key, items: [] },
          { title: "Returning this season · " + period.key, items: [] }
        ];
        entries.forEach(function (entry) { rows[entry.returning ? 1 : 0].items.push(entry.card); });
        return { key: period.key, updated: Date.now(), rows: rows.filter(function (row) { return row.items.length; }) };
      });
    }
    var promise = page(1).then(function (catalog) {
      seasonal.cached = catalog;
      try { localStorage.setItem("seasonalCatalog", JSON.stringify(catalog)); } catch (error) {}
      return catalog;
    });
    seasonal.pending = {key: period.key, promise: promise};
    function done() { if (seasonal.pending && seasonal.pending.promise === promise) seasonal.pending = null; }
    promise.then(done, done);
    return promise;
  },

  snapshot: function (period) {
    if (!seasonal.cached) {
      try { seasonal.cached = JSON.parse(localStorage.getItem("seasonalCatalog")); } catch (error) {}
    }
    if (!seasonal.cached || seasonal.cached.key !== period.key) {
      seasonal.cached = localShelves.readJson("server/data/seasonal.json");
    }
    return seasonal.cached && seasonal.cached.key === period.key ? seasonal.cached : null;
  },
};
