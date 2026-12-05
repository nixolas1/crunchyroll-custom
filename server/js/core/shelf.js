// Shelf motion shared by the home and my list screens. Vertical moves are one
// translate3d on the track. Horizontal rails stay on slick, but the timing
// lives on .slick-track in CSS so a new move retargets instead of restarting.
window.shelf = {
  ease: "cubic-bezier(0.32, 0.45, 0.2, 1)",

  reducedMotion: function () {
    return (
      !!window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  },

  railOptions: function (options) {
    return Object.assign(
      {
        dots: false,
        arrows: false,
        infinite: false,
        slidesToScroll: 1,
        speed: shelf.reducedMotion() ? 0 : 720,
        cssEase: shelf.ease,
        useTransform: true,
        waitForAnimate: false,
      },
      options
    );
  },

  // Scrolls a list (position: relative) just enough to keep `item` inside a
  // viewport of `height` px.
  reveal: function (list, item, height) {
    if (!list || !item || !(height > 0)) {
      return;
    }
    var offset = -(list._offset || 0);
    var top = item.offsetTop;
    var bottom = top + item.offsetHeight;
    if (top < offset) {
      offset = top;
    } else if (bottom > offset + height) {
      offset = bottom - height;
    }
    list._offset = -Math.max(0, offset);
    list.style.transform = "translate3d(0," + list._offset + "px,0)";
  },

  // Moves `track` so `row` sits at the top of the track's viewport.
  scrollTo: function (track, row) {
    if (!track) {
      return;
    }
    var y = row ? row.offsetTop : 0;
    track.style.transform = "translate3d(0," + -y + "px,0)";
  },

  swapBanner: function (root, item) {
    if (!root || !item) return;
    var bg = root.querySelector(".details .background");
    var image = bg && bg.querySelector("img");
    if (!image) return;
    var url = item.heroArt || item.background;
    var series = item.seriesId || item.id;
    var sameSeries = series && bg.bannerSeries === series;
    if (sameSeries && bg.bannerUrl === url) return;
    bg.bannerSeries = series;
    bg.bannerUrl = url;
    if (bg.incoming) {
      bg.incoming.remove();
      bg.incoming = null;
    }
    var fallback = !!item.poster && url === item.poster;
    if (!url || !sameSeries || !image.complete || !image.naturalWidth ||
        image.getAttribute("src") === url || shelf.reducedMotion()) {
      bg.classList.toggle("poster-fallback", fallback);
      if (url && image.getAttribute("src") !== url) image.src = url;
      return;
    }
    var incoming = image.cloneNode(false);
    incoming.removeAttribute("id");
    bg.incoming = incoming;
    incoming.onload = function () {
      if (bg.incoming !== incoming) return;
      bg.appendChild(incoming);
      var fade = incoming.animate([{ opacity: 0 }, { opacity: 1 }], 240);
      fade.onfinish = function () {
        if (bg.incoming !== incoming) return;
        bg.classList.toggle("poster-fallback", fallback);
        image.src = url;
        incoming.remove();
        bg.incoming = null;
      };
    };
    incoming.onerror = function () {
      if (bg.incoming === incoming) {
        bg.incoming = null;
        bg.bannerUrl = null;
      }
    };
    incoming.src = url;
  },
};
