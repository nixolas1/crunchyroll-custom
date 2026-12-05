window.menu = {
  id: "menu-screen",
  options: [
    {
      id: "profilesScreen",
      label: "menu.profiles",
      icon: "fa-solid fa-user",
      tool: true,
      action: "profilesScreen.init",
      hidden: true
    },
    {
      id: "search",
      label: "menu.search",
      icon: "fa-solid fa-magnifying-glass",
      action: "search.init",
    },
    {
      id: "home",
      label: "menu.home",
      icon: "fa-solid fa-house",
      action: "home.restart",
    },
    {
      id: "mylist",
      label: "menu.list",
      icon: "fa-solid fa-bookmark",
      action: "mylist.init",
    },
    {
      id: "historyScreen",
      label: "menu.history",
      icon: "fa-solid fa-clock-rotate-left",
      action: "historyScreen.init",
    },
    {
      id: "browse",
      label: "menu.browse",
      icon: "fa-regular fa-rectangle-list",
      action: "browse.init",
    },
    {
      id: "settings",
      label: "menu.settings",
      icon: "fa-solid fa-gear",
      tool: true,
      action: "settings.init",
    },
    {
      id: "logout",
      label: "menu.logout",
      icon: "fa-solid fa-sign-out",
      tool: true,
      event: "logout",
    },
  ],
  selected: 2,
  previous: NaN,
  isOpen: false,

  cached: {},
  dirty: {},

  invalidate: function (ids) {
    ids.forEach(function (id) { menu.dirty[id] = true; });
  },

  discard: function (node) {
    $(node).find(".slick-initialized").slick("unslick");
    $(node).remove();
  },

  clearCache: function () {
    Object.keys(menu.cached).forEach(function (id) { menu.discard(menu.cached[id]); });
    menu.cached = {};
    menu.dirty = {};
    mylist.data.lists = [];
    mylist.data.loadedLists = 0;
    mylist.selectedRow = 0;
    menu.selected = 2;
  },

  restore: function (screen) {
    var node = menu.cached[screen.id];
    delete menu.cached[screen.id];
    var dirty = menu.dirty[screen.id];
    delete menu.dirty[screen.id];
    if (!node) return false;
    if (dirty) {
      menu.discard(node);
      return false;
    }
    document.body.appendChild(node);
    main.state = screen.id;
    if (screen === home) home.armSlide();
    return true;
  },

  init: function (reset) {
    var menu_element = document.createElement("div");
    menu_element.id = this.id;

    var tool_options = "";
    var menu_options = "";

    menu.options.forEach((element, index) => {
      if (!element.hidden) {
        if (!!element.tool) {
          tool_options += `
          <a class="option ${
            reset && element.id === "settings"
              ? "selected"
              : index === menu.selected
              ? "selected"
              : ""
          }">
            <i class="${element.icon}"></i>
            <p>${translate.go(element.label)}</p>
          </a>`;
        } else {
          menu_options += `
          <a class="option ${
            !reset && index === menu.selected ? "selected" : ""
          }">
            <i class="${element.icon}"></i>
            <p>${translate.go(element.label)}</p>
          </a>`;
        }
      }
    });

    menu_element.innerHTML = `
    <div class="content">
      <div class="options">
        <div class="option profile ${session.storage.account.premium ? "premium" : ""}">
          <div class="avatar">
            <img src="https://static.crunchyroll.com/assets/avatar/170x170/${
              session.storage.account.avatar
            }">
          </div>
          <div class="profile-text">
            <div class="profile-name">
              <span id="active-profile-name">${session.get_active_profile_name()}</span>
              <i class="fa-solid fa-crown"></i>
            </div>
          </div>
        </div>
        ${menu_options}
      </div>
      <div class="tools">
        ${tool_options}
      </div>
    </div>`;

    !document.getElementById(this.id) && document.body.appendChild(menu_element);
  },

  destroy: function () {
    if (menu.isOpen) {
      menu.close();
    }
    document.getElementById(this.id) &&
      document.body.removeChild(document.getElementById(this.id));
  },

  open: function () {
    menu.isOpen = true;
    $("body").addClass("open-menu");
    $(`#${menu.id} .option.selected`).addClass("focus");
    this.previous = main.state;
    main.state = this.id;
  },

  close: function () {
    menu.isOpen = false;
    $("body").removeClass("open-menu");
    $(`#${menu.id} .option`).removeClass("focus");
    main.state = this.previous;
  },

  move: function () {
    var options = "";
    (menu.option.root
      ? menu.options
      : menu.options[menu.option.item].childs
    ).forEach((element, index) => {
      options += `<div class="option ${element.icon}${
        this.option.selected === index ? " selected" : ""
      }">${element.text ? element.text : ""}</div>`;
      if (this.option.selected === index) {
        document.getElementById(this.id + "-title").innerText = element.title;
      }
    });
    document.getElementById(`${menu.id}-options`).innerHTML = options;
  },

  keyDown: function (event) {
    switch (event.keyCode) {
      case tvKey.KEY_RIGHT:
        menu.close();
        break;
      case tvKey.IS_KEY_BACK(event.keyCode):
        exit.init();
        break;
      case tvKey.KEY_UP:
        var options = $(`#${menu.id} .option`);
        var current = options.index($(`#${menu.id} .option.focus`));
        options.removeClass("focus");
        options.eq(current > 0 ? current - 1 : current).addClass("focus");
        break;
      case tvKey.KEY_DOWN:
        var options = $(`#${menu.id} .option`);
        var current = options.index($(`#${menu.id} .option.focus`));
        options.removeClass("focus");
        options
          .eq(current < options.length - 1 ? current + 1 : current)
          .addClass("focus");
        break;
      case tvKey.KEY_ENTER:
      case tvKey.KEY_PANEL_ENTER:
        var options = $(`#${menu.id} .option`);
        var current = options.index($(`#${menu.id} .option.focus`));
        if (menu.options[current].action) {
          var selected = options.index($(`#${menu.id} .option.selected`));
          menu.close();
          if (selected === current) return;
          var old = window[menu.options[selected].id];
          var next = window[menu.options[current].id];
          var node = document.getElementById(old.id);
          if (node) {
            if (old === home) home.stopCarousel();
            if (old === search) clearTimeout(search.timer);
            menu.cached[old.id] = node.parentNode.removeChild(node);
          }
          options.removeClass("selected");
          options.eq(current).addClass("selected");
          menu.selected = current;
          main.state = next.id;
          if (!menu.restore(next)) {
            var method = menu.options[current].action.split(".")[1];
            next[method]();
          }
        } else if (menu.options[current].event) {
          window.main.events[menu.options[current].event]();
        }
        break;
    }
  },
};
