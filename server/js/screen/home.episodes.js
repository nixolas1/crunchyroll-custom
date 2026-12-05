// One panel belongs to one mounted details screen. Ignore replies after it closes.
window.home_episodes = {
  panel: null,

  init: function (item) {
    var root = document.createElement("section");
    root.className = "series-episodes";
    root.innerHTML = '<div class="season-heading"></div><div class="episode-scroll"></div>';
    document.querySelector("#home-screen .details").appendChild(root);
    document.body.classList.add("with-episodes");
    var heading = root.firstChild;
    var list = root.lastChild;
    var seasons = [];
    var episodes = [];
    var seasonIndex = 0;
    var cursor = 0;
    var picking = false;
    var generation = 0;
    var failure = false;
    var panel = home_episodes.panel = { root: root, focused: false, key: key, focus: focus };
    function current() { return home_episodes.panel === panel; }

    function loadSeasons() {
      failure = false;
      heading.textContent = "Episodes";
      list.textContent = "Loading seasons…";
      service.seasons({ data: { id: item.seriesId || item.id }, success: function (response) {
        if (!current()) return;
        seasons = mapper.seasons(response);
        if (!seasons.length) { failed(); return; }
        var resume = home_details.data.continue || item;
        seasonIndex = Math.max(0, seasons.findIndex(function (s) { return Number(s.number) === Number(resume.season_number); }));
        loadSeason(resume.episode_number);
      }, error: failed });
    }

    function failed() {
      if (!current()) return;
      failure = true;
      list.textContent = "Episodes unavailable · Press OK to retry";
    }

    function loadSeason(resumeNumber) {
      var request = ++generation;
      failure = false;
      episodes = [];
      picking = false;
      cursor = 0;
      heading.textContent = "Season " + seasons[seasonIndex].number + (seasons.length > 1 ? "  ▾" : "");
      list.textContent = "Loading episodes…";
      service.episodes({ data: { id: seasons[seasonIndex].id }, success: function (response) {
        if (!current() || request !== generation) return;
        mapper.episodes(response, function (items) {
          if (!current() || request !== generation) return;
          episodes = items;
          cursor = Math.max(0, items.findIndex(function (e) { return resumeNumber && e.episode_number === resumeNumber; }));
          render();
        });
      }, error: function () { if (request === generation) failed(); } });
    }

    function render() {
      list.textContent = "";
      var items = picking ? seasons : episodes;
      if (!items.length) list.textContent = "No episodes available";
      var start = Math.max(0, Math.min(cursor - 1, items.length - 4));
      for (var i = start; i < Math.min(items.length, start + 4); i++) {
        var entry = items[i];
        var row = document.createElement("div");
        row.className = "episode-line" + (i === cursor ? " current" : "");
        if (picking) {
          row.textContent = "Season " + entry.number + " · " + entry.title;
        } else {
          var art = document.createElement("div");
          art.className = "episode-art";
          var img = document.createElement("img");
          img.src = entry.background;
          art.appendChild(img);
          art.insertAdjacentHTML("beforeend", mapper.progressPill(entry));
          row.appendChild(art);
          var copy = document.createElement("div");
          var meta = document.createElement("small");
          meta.textContent = "E" + entry.episode_number + (entry.duration ? " · " + entry.duration + " min" : "") + (entry.fullyWatched ? " · Watched" : "");
          var title = document.createElement("strong");
          title.textContent = entry.title;
          copy.appendChild(meta);
          copy.appendChild(title);
          row.appendChild(copy);
        }
        list.appendChild(row);
      }
      heading.classList.toggle("current", cursor === -1);
    }

    function focus(on) {
      panel.focused = on;
      root.classList.toggle("focused", on);
      document.body.classList.toggle("episode-focus", on);
    }

    function key(code) {
      if (code === tvKey.KEY_LEFT || code === tvKey.IS_KEY_BACK(code)) {
        if (picking) loadSeason();
        else focus(false);
        return;
      }
      var count = picking ? seasons.length : episodes.length;
      if (code === tvKey.KEY_ENTER || code === tvKey.KEY_PANEL_ENTER) {
        if (failure) { if (seasons.length) loadSeason(); else loadSeasons(); }
        else if (picking) { seasonIndex = cursor; loadSeason(); }
        else if (cursor === -1) {
          picking = true;
          cursor = seasonIndex;
          heading.textContent = "Choose season";
          render();
        } else if (episodes[cursor]) video.init(episodes[cursor]);
      } else if (count && (code === tvKey.KEY_UP || code === tvKey.KEY_DOWN)) {
        var min = !picking && seasons.length > 1 ? -1 : 0;
        cursor = Math.max(min, Math.min(count - 1, cursor + (code === tvKey.KEY_UP ? -1 : 1)));
        render();
      }
    }
    loadSeasons();
  },

  destroy: function () {
    if (home_episodes.panel) home_episodes.panel.root.remove();
    home_episodes.panel = null;
    document.body.classList.remove("with-episodes", "episode-focus");
  },
};
