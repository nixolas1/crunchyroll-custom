window.home = {
  id: "home-screen",
  data: {
    main: NaN,
  },
  position: 0,
  saved: false,
  watchToken: 0,
  fromCategory: {
    index: NaN,
    state: false,
  },
  iconPlay:
    '<svg viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="M5 3.2v11.6L15 9 5 3.2z"/></svg>',
  iconInfo:
    '<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path fill="currentColor" d="M8.1 8h1.8v5H8.1zm0-2.6h1.8V7H8.1z"/></svg>',
  iconSave:
    '<svg class="icon-save" viewBox="0 0 18 18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M5 3h8v12l-4-2.4L5 15V3z"/></svg>',

  init: function () {
    var home_element = document.createElement("div");
    home_element.id = home.id;

    var lists = home.data.main.lists;
    var startOnContinue = !home.fromCategory.state && localShelves.isContinueRow(lists[0]) && lists[0].items.length > 0;
    if (startOnContinue) home.data.main.banner = lists[0].items[0];
    home.position = startOnContinue ? 1 : 0;
    var period = seasonal.period(new Date());
    var catalog = home.fromCategory.state ? null : seasonal.snapshot(period);
    if (catalog) lists.splice(1, 0, ...catalog.rows);
    var poster_items = lists.map(home.rowMarkup).join("");

    home_element.innerHTML = `
    <div class="content">
      ${
        home.fromCategory.state
          ? `<div class="browse-back"><span></span><p>${home.fromCategory.title}</p></div>`
          : ""
      }
      <div class="details${startOnContinue ? "" : " full"}">
        <div class="background">
          <img class="banner-layer shown" src="${home.data.main.banner.background}" alt="">
        </div>
        <div class="info">
          <div class="title resize"><span>${home.data.main.banner.title}</span></div>
          <div class="meta"></div>
          <div class="description resize">${home.firstSentence(
            home.data.main.banner.description
          )}</div>
          <div class="buttons">
            <a class="selected" data-action="play" aria-label="${translate.go(
              "home.banner.play"
            )}">${home.iconPlay}</a>
            <a data-action="info" aria-label="${translate.go(
              "home.banner.info"
            )}">${home.iconInfo}</a>
            <a data-action="save" aria-label="${translate.go(
              "home.details.add"
            )}">${home.iconSave}</a>
          </div>
        </div>
      </div>
      <div class="rows">
        <div class="rows-track">
          ${poster_items}
        </div>
      </div>
      <div class="logo-fixed">
        <img src="server/img/logo-big.png"/>
      </div>
    </div>`;

    document.body.appendChild(home_element);

    if (!home.fromCategory.state && (!catalog || Date.now() - catalog.updated > 86400000)) {
      seasonal.load(period).then(function (fresh) {
        // A populated page keeps its ordering and focus until its next rebuild.
        if (catalog || home.data.main === null || home.data.main.lists !== lists) return;
        var track = home_element.querySelector(".rows-track");
        var index = Math.max(1, home.position);
        index = Math.min(index, lists.length);
        var anchor = track.children[index];
        lists.splice(index, 0, ...fresh.rows);
        var markup = fresh.rows.map(home.rowMarkup).join("");
        if (anchor) anchor.insertAdjacentHTML("beforebegin", markup);
        else track.insertAdjacentHTML("beforeend", markup);
        if (main.state === home.id && !index) home.scrollRows(0);
      }).catch(function () { /* Home remains usable with the available shelves. */ });
    }

    var rails = $(`#${home.id} .rows .row-content`);
    if (rails.length) {
      if (startOnContinue) rails[0].classList.add("selected");
      home.scrollRows(0);
      rails[0].slick.slickGoTo(0);
    }

    main.state = home.id;
    try {
      var banner = home.data.main.banner;
      home.watchId = banner.id || "";
      home.applyCopy(banner);
      home.syncSave(banner);
    } catch (error) {
      console.log(error);
    }
    changelog.init();
  },

  rowMarkup: function (row) {
    if (!row.items.length) return "";
    return `<div class="row"><div class="row-title">${home.shelfTitle(row)}</div>
      <div class="row-content ${row.items[0].display}"></div></div>`;
  },

  destroy: function () {
    home.position = 0;
    document.body.removeChild(document.getElementById(home.id));
  },

  scrollRows: function (index) {
    var rails = document.querySelectorAll("#home-screen .rows-track .row-content");
    for (var i = Math.max(index, 0); i < Math.min(index + 2, rails.length); i++) {
      var rail = rails[i];
      if (rail.slick) continue;
      var items = home.data.main.lists[i].items;
      var display = items[0].display;
      rail.innerHTML = items.map(home.createItem).join("") + home.createEmptyItem(display).repeat(9);
      $(rail).slick(shelf.railOptions({ slidesToShow: display === "episode" ? 5.5 : 10 }));
    }
    home.sizeFocusedRail(home.position > 0 ? rails[index] : null);
    shelf.scrollTo(
      $(`#${home.id} .rows-track`)[0],
      $(`#${home.id} .rows-track .row`)[index]
    );
  },

  sizeFocusedRail: function (next) {
    var previous = home.focusedRail;
    if (previous === next) return;
    home.focusedRail = next;
    [previous, next].forEach(function (rail) {
      if (!rail || !rail.isConnected || !rail.slick) return;
      var episode = rail.classList.contains("episode");
      var count = rail === next ? (episode ? 4.5 : 7.5) : (episode ? 5.5 : 10);
      var slider = rail.slick;
      slider.slickSetOption("slidesToShow", count, false);
      slider.setPosition();
      slider.setSlideClasses(slider.currentSlide);
    });
  },

  show_details: function () {
    if (home.position > 0) {
      var item =
        home.data.main.lists[home.position - 1].items[
          $(".row-content")[home.position - 1].slick.currentSlide
        ];
      shelf.swapBanner(document.getElementById(home.id), item);
      home.applyCopy(item);
      return;
    }
    var banner = home.data.main.banner;
    shelf.swapBanner(document.getElementById(home.id), banner);
    home.applyCopy(banner);
  },

  focusPlay: function () {
    var buttons = document.querySelectorAll(
      "#" + home.id + " .details .buttons a"
    );
    var i;
    for (i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle(
        "selected",
        buttons[i].getAttribute("data-action") === "play"
      );
    }
  },

  heroButtons: function () {
    return document.querySelectorAll(
      "#" + home.id + " .details .info .buttons a"
    );
  },

  // Save is hidden when the slide has no series id. Left/Right skip it.
  heroCircleOpen: function (button) {
    if (!button || button.classList.contains("is-hidden")) {
      return false;
    }
    var action = button.getAttribute("data-action");
    if (!action) {
      return false;
    }
    if (action === "save") {
      var item = home.data.main.banner;
      if (!item || !item.id) {
        return false;
      }
    }
    return true;
  },

  selectHeroCircle: function (buttons, index) {
    var i;
    for (i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle("selected", i === index);
    }
  },

  nearestOpenHeroCircle: function (buttons, from, direction) {
    var i;
    if (direction < 0) {
      for (i = from - 1; i >= 0; i--) {
        if (home.heroCircleOpen(buttons[i])) {
          return i;
        }
      }
      return -1;
    }
    for (i = from + 1; i < buttons.length; i++) {
      if (home.heroCircleOpen(buttons[i])) {
        return i;
      }
    }
    return -1;
  },

  keepHeroCircleVisible: function () {
    var buttons = home.heroButtons();
    var current = -1;
    var i;
    var target;
    for (i = 0; i < buttons.length; i++) {
      if (buttons[i].classList.contains("selected")) {
        current = i;
        break;
      }
    }
    if (current >= 0 && home.heroCircleOpen(buttons[current])) {
      return;
    }
    target = -1;
    if (current >= 0) {
      target = home.nearestOpenHeroCircle(buttons, current, -1);
    }
    if (target < 0) {
      target = home.nearestOpenHeroCircle(buttons, -1, 1);
    }
    if (target < 0) {
      return;
    }
    home.selectHeroCircle(buttons, target);
  },

  moveHeroCircle: function (direction) {
    var buttons = home.heroButtons();
    var current = -1;
    var i;
    var target;
    for (i = 0; i < buttons.length; i++) {
      if (buttons[i].classList.contains("selected")) {
        current = i;
        break;
      }
    }
    if (current < 0) {
      home.keepHeroCircleVisible();
      return "stay";
    }
    target = home.nearestOpenHeroCircle(buttons, current, direction);
    if (target >= 0) {
      home.selectHeroCircle(buttons, target);
      return "moved";
    }
    if (home.heroCircleOpen(buttons[current])) {
      return direction < 0 ? "menu" : "stay";
    }
    home.keepHeroCircleVisible();
    return "stay";
  },

  firstSentence: function (text) {
    var trimmed = String(text || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!trimmed) {
      return "";
    }
    var match = trimmed.match(/^[^.!?。！？]+[.!?。！？]/);
    return match ? match[0].trim() : trimmed;
  },

  applyCopy: function (item, root) {
    root = root || document.getElementById(home.id);
    if (!root || !item) {
      return;
    }
    var heading = root.querySelector(".details .info .title");
    var summary = root.querySelector(".details .info .description");
    var meta = root.querySelector(".details .info .meta");
    if (heading) {
      var line = heading.querySelector("span");
      if (line) line.textContent = item.title || "";
      else heading.textContent = item.title || "";
    }
    if (summary) {
      summary.textContent = home.firstSentence(item.description);
    }
    if (!meta && summary) {
      meta = document.createElement("div");
      meta.className = "meta";
      summary.parentNode.insertBefore(meta, summary);
    }
    if (!meta) return;
    shelf.swapBanner(root, item);
    var info = meta.parentNode;
    var seriesId = item.seriesId || item.id;
    function paint() {
      meta.textContent = "";
      function label(value, css) {
        if (!value) return;
        var span = document.createElement("span");
        span.className = css;
        span.textContent = value;
        meta.appendChild(span);
      }
      var seasons = item.seasonCount;
      var episodes = item.episodeCount;
      label(seasons && seasons + (seasons === 1 ? " season" : " seasons"), "seasons");
      label(episodes && episodes + (episodes === 1 ? " episode" : " episodes"), "count");
      label(home.lengthById && home.lengthById[seriesId] && home.lengthById[seriesId] + " min", "runtime");
      var genres = item.genres || (item.source !== "anilist" && item.categories) || [];
      label(genres.filter(function (genre) { return typeof genre === "string"; })
        .slice(0, 3).map(function (genre) { return genre.replace(/[_-]/g, " "); }).join(" · "), "genres");
      label(item.status && "[" + item.status + "]", "status");
      home.placeScore(home_details.audienceScore(item), info);
    }
    var token = root.scoreToken = (root.scoreToken || 0) + 1;
    paint();
    home.seriesLength(item, seriesId, function () {
      if (root.scoreToken === token) paint();
    });
    if (seriesId && !item.heroLoaded) {
      service.object({
        data: seriesId,
        success: function (response) {
          var row = response && response.data && response.data[0];
          if (!row) return;
          var panel = row.panel || row;
          Object.assign(item, mapper.seriesFacts(panel));
          if (panel.rating) item.rating = panel.rating;
          if (root.id === mylist.id || item.background === item.poster || !item.background) {
            var wide = mapper.wideStill(panel.images);
            if (wide) item.heroArt = wide;
          }
          item.heroLoaded = true;
          if (root.scoreToken === token) {
            shelf.swapBanner(root, item);
            paint();
          }
        },
      });
    }
  },

  shelfTitle: function (row) {
    var title = String((row && row.title) || "");
    var type = String((row && row.responseType) || "");
    if (title.toLowerCase().indexOf("top pick") !== -1 || type === "recommendations") {
      return "Crunchyroll recommendations";
    }
    return title;
  },

  placeScore: function (label, info) {
    if (!info) return;
    var existing = info.querySelector(".rating");
    if (existing) existing.remove();
    if (!label) return;
    var meta = info.querySelector(".meta");
    if (!meta) return;
    var node = document.createElement("span");
    node.className = "rating";
    var icon = document.createElement("i");
    icon.className = "fa-solid fa-star";
    icon.setAttribute("aria-hidden", "true");
    var text = document.createElement("span");
    text.textContent = label;
    node.appendChild(icon);
    node.appendChild(text);
    meta.insertBefore(node, meta.firstChild);
  },

  // Most common episode length for this series, in whole minutes.
  // The series record has a count and no runtime, so the first season supplies it.
  seriesLength: function (item, seriesId, paint) {
    if (!seriesId || item.type === "movie" || item.type === "movie_listing") {
      return;
    }
    var cached = home.lengthById && home.lengthById[seriesId];
    if (cached && item.seasonCount) return;
    var token = (home.lengthToken || 0) + 1;
    home.lengthToken = token;
    service.seasons({
      data: { id: seriesId },
      success: function (response) {
        if (token !== home.lengthToken) {
          return;
        }
        var seasons = [];
        try {
          seasons = mapper.seasons(response) || [];
        } catch (error) {
          seasons = [];
        }
        if (!seasons.length || !seasons[0].id) {
          return;
        }
        if (!item.episodeCount && seasons.every(function (season) { return season.episodeCount > 0; })) {
          item.episodeCount = seasons.reduce(function (sum, season) { return sum + season.episodeCount; }, 0);
        }
        if (!item.seasonCount) {
          item.seasonCount = seasons.length;
        }
        paint();
        if (cached) return;
        service.episodes({
          data: { id: seasons[0].id },
          success: function (episodeResponse) {
            if (token !== home.lengthToken) {
              return;
            }
            var minutes = home.typicalMinutes(episodeResponse);
            if (!minutes) {
              return;
            }
            if (!home.lengthById) {
              home.lengthById = {};
            }
            home.lengthById[seriesId] = minutes;
            paint();
          },
          error: function () {},
        });
      },
      error: function () {},
    });
  },

  typicalMinutes: function (response) {
    var items = (response && response.items) || [];
    var counts = {};
    var best = 0;
    var bestCount = 0;
    items.forEach(function (episode) {
      var minutes = Math.round((episode.duration_ms || 0) / 60000);
      if (minutes <= 0) {
        return;
      }
      counts[minutes] = (counts[minutes] || 0) + 1;
      if (counts[minutes] > bestCount) {
        best = minutes;
        bestCount = counts[minutes];
      }
    });
    return best;
  },

  syncSave: function (item) {
    var button = document.querySelector(
      "#" + home.id + " .details .buttons a[data-action='save']"
    );
    if (!button) {
      return;
    }
    var token = (home.watchToken || 0) + 1;
    home.watchToken = token;
    home.saved = false;
    button.classList.remove("is-saved");
    if (!item || !item.id || !window.mylist || !window.service) {
      button.classList.add("is-hidden");
      if (button.classList.contains("selected")) {
        home.keepHeroCircleVisible();
      }
      return;
    }
    button.classList.remove("is-hidden");
    service.inWatchList({
      data: item.id,
      success: function (response) {
        if (token !== home.watchToken) {
          return;
        }
        home.saved = !!(response && response.data && response.data.length > 0);
        button.classList.toggle("is-saved", home.saved);
      },
      error: function (error) {
        if (token !== home.watchToken) {
          return;
        }
        home.saved = false;
        console.log(error);
      },
    });
  },

  toggleSave: function (item) {
    if (!item || !item.id || !window.mylist) {
      return;
    }
    var button = document.querySelector(
      "#" + home.id + " .details .buttons a[data-action='save']"
    );
    var savedId = item.id;
    loading.start();
    mylist.toggleStatus(savedId, !home.saved, {
      success: function () {
        if (home.watchId !== savedId) {
          loading.end();
          return;
        }
        home.saved = !home.saved;
        if (button) {
          button.classList.toggle("is-saved", home.saved);
        }
        loading.end();
      },
      error: function (error) {
        console.log(error);
        loading.end();
      },
    });
  },

  play: function (item) {
    if (!item) {
      return;
    }
    if (item.type === "movie") {
      home_details.init(item);
      return;
    }
    var openDetails = function () {
      loading.end();
      home_details.init(item);
    };
    var start = function (next) {
      loading.end();
      if (next && next.stream) {
        video.init(next);
        return;
      }
      home_details.init(item);
    };
    var saved = home_details.savedEpisode(item);
    if (saved) {
      video.init(saved);
      return;
    }
    loading.start();
    service.continue({
      data: { ids: item.id },
      success: function (response) {
        var next;
        try {
          next = mapper.continue(response);
        } catch (error) {
          console.log(error);
          openDetails();
          return;
        }
        start(next);
      },
      error: function (error) {
        console.log(error);
        openDetails();
      },
    });
  },

  keyDown: function (event) {
    switch (event.keyCode) {
      case tvKey.IS_KEY_BACK(event.keyCode):
        if (!home.fromCategory.state) {
          menu.open();
        } else {
          home.destroy();
          browse.init(home.fromCategory.index);
        }
        break;
      case tvKey.KEY_NEXT:
        break;
      case tvKey.KEY_UP:
        $(".row-content").removeClass("selected");
        if (home.position > 1) {
          home.position--;
          home.scrollRows(home.position - 1);
          $(".row-content")[home.position - 1].slick.slickGoTo(
            $(".row-content")[home.position - 1].slick.getCurrent()
          );
          $(".row-content")[home.position - 1].className =
            $(".row-content")[home.position - 1].className + " selected";
        } else {
          $(".details").addClass("full");
          home.position = 0;
          home.sizeFocusedRail(null);
          home.focusPlay();
        }
        home.show_details();
        break;
      case tvKey.KEY_DOWN:
        if (home.position > 0) {
          $(".row-content").removeClass("selected");
          home.position =
            home.position < home.data.main.lists.length
              ? home.position + 1
              : home.position;
          if (home.position <= home.data.main.lists.length) {
            home.scrollRows(home.position - 1);
            $(".row-content")[home.position - 1].slick.slickGoTo(
              $(".row-content")[home.position - 1].slick.getCurrent()
            );
          }
          $(".row-content")[home.position - 1].className =
            $(".row-content")[home.position - 1].className + " selected";
        } else {
          var first_row = document.querySelector(
            "#" + home.id + " .rows .row-content"
          );
          if (!first_row || !first_row.slick) {
            break;
          }
          $(".details.full").removeClass("full");
          home.position++;
          home.scrollRows(0);
          first_row.slick.slickGoTo(first_row.slick.getCurrent());
          first_row.className = first_row.className + " selected";
        }
        home.show_details();
        break;
      case tvKey.KEY_LEFT:
        if (home.position > 0) {
          if ($(".row-content")[home.position - 1].slick.currentSlide === 0) {
            if (!home.fromCategory.state) {
              menu.open();
            } else {
              home.destroy();
              browse.init(home.fromCategory.index);
            }
          } else {
            $(".row-content")[home.position - 1].slick.prev();
            home.show_details();
          }
        } else if (home.moveHeroCircle(-1) === "menu") {
          if (!home.fromCategory.state) {
            menu.open();
          } else {
            home.destroy();
            browse.init(home.fromCategory.index);
          }
        }
        break;
      case tvKey.KEY_RIGHT:
        if (home.position > 0) {
          var currentList = home.data.main.lists[home.position - 1];
          var currentSlide = $(".row-content")[home.position - 1];

          if (currentSlide.slick.currentSlide < currentList.items.length - 1) {
            if (home.fromCategory.state && currentList.lazy) {
              if (
                currentList.items.length > 15 &&
                currentSlide.slick.currentSlide > currentList.items.length - 10
              ) {
                currentList.lazy = false;
                loading.start();
                mapper.loadCategoryListAsync(
                  `${home.data.main.category},${currentList.id}`,
                  currentList.items.length,
                  20,
                  home.position - 1,
                  {
                    success: function (response, index) {
                      home.data.main.lists[index].lazy =
                        response.items.length === 20;
                      home.addToList(index, mapper.mapItems(response.items));
                      loading.end();
                    },
                    error: function (error) {
                      console.log(error);
                      loading.end();
                    },
                  }
                );
              }
            }
            currentSlide.slick.next();
            home.show_details();
          }
        } else {
          home.moveHeroCircle(1);
        }
        break;
      case tvKey.KEY_ENTER:
      case tvKey.KEY_PANEL_ENTER:
        var item =
          home.position > 0
            ? home.data.main.lists[home.position - 1].items[
                $(".row-content")[home.position - 1].slick.currentSlide
              ]
            : home.data.main.banner;
        if (home.position > 0) {
          home_details.init(item);
          break;
        }
        var selected = document.querySelector(
          "#" + home.id + " .details .buttons a.selected"
        );
        var action = selected ? selected.getAttribute("data-action") : "play";
        if (action === "play") {
          home.play(item);
        } else if (action === "save") {
          home.toggleSave(item);
        } else {
          home_details.init(item);
        }
        break;
    }
  },

  restart: function () {
    home.position = 0;
    home.fromCategory.state = false;
    home.fromCategory.index = NaN;
    loading.start();
    home.data.main = null;
    service.home({
      success: function (response) {
        if (!response || !Array.isArray(response.data)) {
          loading.end();
          return;
        }
        try {
          mapper.home(response, {
            success: function () {
              try {
                home.init();
                loading.end();
              } catch (error) {
                console.log(error);
                loading.end();
              }
            },
          });
        } catch (error) {
          console.log(error);
          loading.end();
        }
      },
      error: function (error) {
        loading.end();
        console.log(error);
      },
    });
  },

  addToList: function (index, newItems) {
    var itemsCount = home.data.main.lists[index].items.length;
    var currentSlide = $(".row-content")[home.position - 1];
    home.data.main.lists[index].items =
      home.data.main.lists[index].items.concat(newItems);

    // remove empty items for prevent move error
    for (var index = 0; index < 9; index++) {
      currentSlide.slick.slickRemove(itemsCount + 8 - index);
    }

    // added new items
    newItems.forEach((element) =>
      currentSlide.slick.slickAdd(home.createItem(element))
    );

    // added empty items for prevent move error
    for (var index = 0; index < 9; index++) {
      currentSlide.slick.slickAdd(home.createEmptyItem(newItems[0].display));
    }
  },

  createItem: function (item) {
    var playhead =
      item.display === "serie" ? "" : mapper.progressPill(item);
    var name = String(item.serie || item.title || "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return `
    <div class="item">
      <div class="poster ${item.display}">
        ${
          item.display !== "serie"
            ? '<img decoding="async" data-lazy="' + item.background + '">' + playhead
            : '<img decoding="async" data-lazy="' + item.poster + '">'
        }
      </div>
      <div class="home-card-name">${name}</div>
    </div>`;
  },

  createEmptyItem: function (type) {
    return `
    <div class="item">
      <div class="poster ${type}">
        <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=">
      </div>
    </div>`;
  },
};
