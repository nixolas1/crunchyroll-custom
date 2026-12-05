window.mylist = {
  id: "mylist-screen",
  previous: NaN,
  data: {
    loadedLists: 0,
    lists: [],
  },
  selectedRow: 0,

  init: function () {
    mylist.data.lists = [];
    mylist.data.loadedLists = 0;
    mylist.selectedRow = 0;
    var mylist_element = document.createElement("div");
    mylist_element.id = mylist.id;
    loading.start();
    mylist.loadLists({
      success: function () {
        mylist_element.innerHTML = `
        <div class="content">
          <div class="details">
            <div class="background">
              <img id="generic-background" class="banner-layer shown" alt="">

            </div>
            <div class="information info">
              <div id="generic-title" class="title"></div>
              <div class="meta"></div>
              <div class="extra-info"></div>
              <div id="generic-description" class="description"></div>
            </div>
          </div>
          <div class="lists">
            <div class="inner-lists">
              ${mylist.generateLists()}
              <div class="list-end" ${mylist.data.lists.length ? "hidden" : ""}>
                <img src="server/img/empty_data.png"/>
                <div class="text">${translate.go("lists.empty")}</div>
              </div>
            </div>
          </div>
          <div class="logo-fixed">
            <img src="server/img/logo-big.png"/>
          </div>
        </div>`;

        document.body.appendChild(mylist_element);

        $(`#${mylist.id} .lists .row-content`).slick(
          shelf.railOptions({ slidesToShow: 4.5 })
        );
        mylist_element.loadedAt = Date.now();
        mylist.details();
        loading.end();
      },
      error: function (error) {
        console.log(error);
        mylist_element.innerHTML = `
        <div class="content">
          error
          <div class="logo-fixed">
            <img src="server/img/logo-big.png"/>
          </div>
        </div>`;
        document.body.appendChild(mylist_element);
        loading.end();
      },
    });
  },

  destroy: function () {
    mylist.data.lists = [];
    mylist.data.loadedLists = 0;
    mylist.selectedRow = 0;
    document.body.removeChild(document.getElementById(mylist.id));
  },

  keyDown: function (event) {
    if (!mylist.data.lists.length) { menu.open(); return; }
    switch (event.keyCode) {
      case tvKey.KEY_BACK:
      case tvKey.KEY_ESCAPE:
        menu.open();
        break;
      case tvKey.KEY_UP:
        var options = $(`.row`);
        var current = mylist.selectedRow;

        options.removeClass("selected");
        var newCurrent = current > 0 ? current - 1 : current;
        options.eq(newCurrent).addClass("selected");
        mylist.selectedRow = newCurrent;
        shelf.scrollTo($(".inner-lists")[0], $(".inner-lists .row")[newCurrent]);
        mylist.details();
        break;
      case tvKey.KEY_DOWN:
        // -235px
        var options = $(`.row`);
        var current = mylist.selectedRow;

        options.removeClass("selected");
        var newCurrent = current < options.length - 1 ? current + 1 : current;
        options.eq(newCurrent).addClass("selected");
        mylist.selectedRow = newCurrent;

        shelf.scrollTo($(".inner-lists")[0], $(".inner-lists .row")[newCurrent]);
        mylist.details();
        break;
      case tvKey.KEY_LEFT:
        if (
          $(".row-content").length === 0 ||
          $(".row-content")[mylist.selectedRow].slick.currentSlide === 0
        ) {
          menu.open();
        } else {
          $(".row-content")[mylist.selectedRow].slick.prev();
          mylist.details();
        }
        break;
      case tvKey.KEY_RIGHT:
        if (
          $(".row-content")[mylist.selectedRow].slick.currentSlide <
          mylist.data.lists[mylist.selectedRow].items.length - 1
        ) {
          $(".row-content")[mylist.selectedRow].slick.next();
          mylist.details();
        }
        break;
      case tvKey.KEY_ENTER:
      case tvKey.KEY_PANEL_ENTER:
        var item =
          mylist.data.lists[mylist.selectedRow].items[
            $(".row-content")[mylist.selectedRow].slick.currentSlide
          ];
        home_details.init(
          item,
          function (item) {
            var home_element = document.createElement("div");
            home_element.id = home.id;
            home_element.innerHTML = `
            <div class="content">
              <div class="details full">
                <div class="background">
                  <img src="${item.background}">
                </div>
                <div class="info">
                  <div class="title resize">${item.title}</div>
                  <div class="description resize">${item.description}</div>
                  <div class="buttons">
                    <a class="selected">${translate.go("home.banner.play")}</a>
                    <a>${translate.go("home.banner.info")}</a>
                  </div>
                </div>
              </div>
              <div class="logo-fixed">
                <img src="server/img/logo-big.png"/>
              </div>
            </div>`;

            document.getElementById(mylist.id).style.display = "none";
            document.body.appendChild(home_element);
          },
          function () {
            document.getElementById(mylist.id).style.display = "block";
            document.getElementById(home.id).remove();
          }
        );
        break;
    }
  },

  loadLists: function (callback) {
    function fetchRows(method, data) {
      return new Promise(function (resolve, reject) {
        service[method]({ data: data, success: function (response) {
          if (response && Array.isArray(response.data)) resolve(response.data);
          else reject(new Error("Unable to read list"));
        }, error: reject });
      });
    }
    var custom = fetchRows("getCustomLists").then(function (lists) {
      return Promise.all(lists.map(function (list) {
        return fetchRows("getCustomListItems", list.list_id).then(function (rows) {
          return { title: list.title, items: mapper.mapItems(rows) };
        });
      }));
    });
    var watchlist = fetchRows("getWatchList").then(function (rows) {
      return mylist.classify(mapper.mapItems(rows));
    });
    Promise.all([watchlist, custom]).then(function (results) {
      var active = results[0].active;
      var watched = results[0].watched;
      var lists = results[1];
      var archive = lists.find(function (list) { return list.title.trim().toLowerCase() === "watched"; });
      if (watched.length) {
        if (!archive) archive = { title: "Watched", items: [] };
        var seen = new Set(watched.map(function (item) { return item.id; }));
        archive.items = watched.concat(archive.items.filter(function (item) { return !seen.has(item.id); }));
      }
      lists = lists.filter(function (list) { return list !== archive; });
      lists.unshift({title: "lists.watchlist", items: active});
      if (archive) lists.push(archive);
      mylist.data.lists = lists.filter(function (list) { return list.items.length; });
      callback.success();
    }).catch(callback.error);
  },

  classify: async function (items) {
    var watched = new Set();
    var queue = items.filter(function (item) {
      return item.episodeId && (item.fullyWatched ||
        (item.durationSeconds > 0 && item.playheadSeconds >= item.durationSeconds - 10 && item.playheadSeconds > 0));
    });
    function read(method, data) {
      return new Promise(function (resolve) {
        var timer = setTimeout(function () { resolve(null); }, 5000);
        function finish(value) { clearTimeout(timer); resolve(value); }
        service[method]({data: data, success: finish, error: function () { finish(null); }});
      });
    }
    async function isLastAvailable(item) {
      var result = await read("seasons", { id: item.id });
      if (!result || !Array.isArray(result.items)) return false;
      var seasons = mapper.seasons(result);
      if (!seasons.length) return false;
      var last = seasons[seasons.length - 1];
      if (Number(last.number) !== Number(item.season_number)) return false;
      var catalog = await read("episodes", { id: last.id });
      if (!catalog || !Array.isArray(catalog.items)) return false;
      var released = catalog.items.filter(function (episode) {
        var date = episode.premium_available_date || episode.episode_air_date;
        return !date || Date.parse(date) <= Date.now();
      });
      var latest = released[released.length - 1];
      return !!latest && (latest.id === item.episodeId ||
        (Number(latest.episode_number) > 0 && Number(latest.episode_number) === Number(item.episode_number) &&
          Number(latest.season_number) === Number(item.season_number)));
    }
    async function worker() {
      while (queue.length) {
        var item = queue.shift();
        var response = await read("continue", {ids: item.episodeId});
        if (!response || !Array.isArray(response.data)) {
          if (await isLastAvailable(item)) watched.add(item);
          continue;
        }
        var next = response.data[0] && response.data[0].panel;
        if ((!response.data.length && !response.total) || (next && next.id === item.episodeId)) {
          watched.add(item);
        } else if (next && next.type === "episode" && next.episode_metadata.series_id === item.id) {
          var replacement = mapper.mapItems(response.data)[0];
          if (replacement) Object.assign(item, replacement, {upNext: true});
        }
      }
    }
    await Promise.all(Array.from({length: Math.min(4, queue.length)}, worker));
    return {
      active: items.filter(function (item) { return !watched.has(item); }),
      watched: items.filter(function (item) { return watched.has(item); })
    };
  },

  generateLists: function () {
    var poster_items = ``;
    mylist.data.lists.forEach((element, index) => {
      if (element.items.length > 0) {
        poster_items += `
      <div class="row ${index === mylist.selectedRow ? "selected" : ""}">
        <div class="row-title">${translate.go(element.title)}</div>
        <div class="row-content fixed-error">`;
        mapper.stampWatchSequence(element.items);
        element.items.forEach((item) => {
          poster_items += mylist.createItem(item);
        });
        for (var index = 0; index < 9; index++) {
          poster_items += mylist.createEmptyItem();
        }
        poster_items += `</div></div>`;
      }
    });

    return poster_items;
  },

  createItem: function (item) {
    var playhead = mapper.progressPill(item);
    var caption = document.createElement("div");
    caption.className = "episode-caption";
    caption.textContent = (item.episode_number ? "E" + item.episode_number + " · " : "") +
      (item.episode || item.title || "");
    return `
    <div class="item">
      <div class="poster">
        <img src="${item.background}"/>
        ${playhead}
      </div>
      ${caption.outerHTML}
    </div>`;
  },

  createEmptyItem: function (type) {
    return `
    <div class="item">
      <div class="poster">
        <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=">
      </div>
    </div>`;
  },

  details: function () {
    var root = document.getElementById(mylist.id);
    var row = mylist.data.lists[mylist.selectedRow];
    if (!root || !row) return;
    var rail = root.querySelectorAll(".row-content")[mylist.selectedRow];
    var item = row.items[rail.slick.currentSlide];
    if (!item) return;
    var marker = item.fullyWatched ? "Watched" : item.playheadSeconds > 0 ? "Continue" : item.upNext ? "Up next" : "";
    var episode = item.episode_number ? "S" + item.season_number + " E" + item.episode_number : "";
    root.querySelector(".extra-info").textContent = [marker, episode, item.episode].filter(Boolean).join(" · ");
    home.applyCopy(item, root);
  },

  toggleStatus: function (id, status, callback) {
    var action = status ? "addWatchlist" : "removeWatchlist";
    service[action]({
      data: {
        content_id: id,
      },
      success: function (response) {
        menu.invalidate([mylist.id, home.id]);
        callback.success(response);
      },
      error: callback.error,
    });
  },
};
