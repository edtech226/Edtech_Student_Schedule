// topics/static/topics/app.js
(function () {
  "use strict";

  // Wait until DOM is ready (works even if script isn't deferred)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  function init() {
    const grid = document.getElementById("calendarGrid");
    const prevBtn = document.getElementById("prevMonth");
    const nextBtn = document.getElementById("nextMonth");
    const monthName = document.getElementById("monthName");
    const yearNum = document.getElementById("yearNum");
    const dayCounter = document.getElementById("dayCounter");
    const dateDisplay = document.getElementById("dateDisplay");
    const topicsContainer = document.getElementById("topicsContainer");
    const tpl = document.getElementById("topicCardTpl");

    // Guard: ensure all required elements exist
    const missing = [
      ["calendarGrid", grid],
      ["prevMonth", prevBtn],
      ["nextMonth", nextBtn],
      ["monthName", monthName],
      ["yearNum", yearNum],
      ["dayCounter", dayCounter],
      ["dateDisplay", dateDisplay],
      ["topicsContainer", topicsContainer],
      ["topicCardTpl", tpl],
    ]
      .filter(([id, el]) => !el)
      .map(([id]) => id);

    if (missing.length) {
      console.error("Missing required elements in HTML:", missing.join(", "));
      return;
    }

    // Helpers first (avoids no-use-before-define lints)
    function isoLocal(d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const da = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${da}`;
    }

    async function selectDate(d, isUnlocked) {
      const label = d.toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      dateDisplay.textContent = label;

      if (!isUnlocked) {
        topicsContainer.innerHTML =
          `<div class="empty locked">Selected date is in the future. It will unlock automatically on that day.</div>`;
        return;
      }

      topicsContainer.innerHTML = `<div class="empty">Loading...</div>`;
      try {
        const resp = await fetch(`/api/topics/?date=${isoLocal(d)}`);
        const data = await resp.json();
        if (data.locked) {
          topicsContainer.innerHTML =
            `<div class="empty locked">Selected date is in the future. It will unlock automatically on that day.</div>`;
          return;
        }
        renderTopics(data.topics);
      } catch (e) {
        console.error(e);
        topicsContainer.innerHTML = `<div class="empty">Failed to load topics.</div>`;
      }
    }

    function renderTopics(items) {
      if (!items || items.length === 0) {
        topicsContainer.innerHTML = `<div class="empty">No topics scheduled for this date.</div>`;
        return;
      }
      topicsContainer.innerHTML = "";
      items.forEach((item) => {
        const node = tpl.content ? tpl.content.cloneNode(true) : fallbackCard();
        const titleEl = node.querySelector
          ? node.querySelector(".topic-title")
          : node.querySelectorTitle;
        if (titleEl) titleEl.textContent = item.title || "";
        topicsContainer.appendChild(node);
      });

      // Fallback builder if <template> isn't supported (old browsers)
      function fallbackCard() {
        const wrapper = document.createElement("div");
        wrapper.className = "topic-card";
        const titleRow = document.createElement("div");
        titleRow.className = "title-row";
        const title = document.createElement("div");
        title.className = "topic-title";
        titleRow.appendChild(title);
        const actions = document.createElement("div");
        actions.className = "actions";
        ["Overview", "Deep Dive", "Pop Quiz"].forEach((t) => {
          const b = document.createElement("button");
          b.className = "pill";
          b.textContent = t;
          actions.appendChild(b);
        });
        wrapper.appendChild(titleRow);
        wrapper.appendChild(actions);
        // expose a handle like querySelector
        wrapper.querySelectorTitle = title;
        return wrapper;
      }
    }

    const today = new Date();
    let current = new Date(today.getFullYear(), today.getMonth(), 1);

    // Event handlers (guarded in case buttons are disabled/hidden in some views)
    if (prevBtn) prevBtn.addEventListener("click", () => { current.setMonth(current.getMonth() - 1); renderCalendar(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { current.setMonth(current.getMonth() + 1); renderCalendar(); });

    renderCalendar();

    function renderCalendar() {
      monthName.textContent = current.toLocaleString("default", { month: "long" });
      yearNum.textContent = current.getFullYear().toString();
      dayCounter.textContent = `Day ${today.getDate()}`;

      grid.innerHTML = "";
      const firstDay = new Date(current.getFullYear(), current.getMonth(), 1);
      const startDay = firstDay.getDay(); // 0-6 Sun-Sat
      const daysInMonth = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();

      // Headers
      const headers = ["S", "M", "T", "W", "T", "F", "S"];
      headers.forEach((h) => {
        const el = document.createElement("div");
        el.className = "cell";
        el.style.fontWeight = "700";
        el.style.opacity = ".7";
        el.textContent = h;
        el.setAttribute("aria-hidden", "true");
        grid.appendChild(el);
      });

      // Leading blanks
      for (let i = 0; i < startDay; i++) {
        const blank = document.createElement("div");
        blank.className = "cell";
        blank.setAttribute("aria-hidden", "true");
        grid.appendChild(blank);
      }

      const cells = {};
      for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(current.getFullYear(), current.getMonth(), d);
        const el = document.createElement("button");
        el.className = "cell";
        el.textContent = String(d);
        el.dataset.date = isoLocal(dateObj);

        const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const isToday = dateObj.toDateString() === today.toDateString();
        const isPast = dateObj <= todayMidnight;

        el.classList.toggle("today", isToday);
        el.classList.toggle("past", isPast);
        el.classList.toggle("future", !isPast);

        el.addEventListener("click", () => selectDate(dateObj, isPast));
        grid.appendChild(el);
        cells[el.dataset.date] = el;
      }

      // Mark days with topics
      fetch(`/api/calendar/?year=${current.getFullYear()}&month=${current.getMonth() + 1}`)
        .then((r) => r.json())
        .then((data) => {
          Object.entries(data.days || {}).forEach(([dayStr, count]) => {
            const d = parseInt(dayStr, 10);
            const key = isoLocal(new Date(current.getFullYear(), current.getMonth(), d));
            const cell = cells[key];
            if (!cell) return;
            const dot = document.createElement("span");
            dot.className = "topic-dot";
            dot.title = `${count} topic${count > 1 ? "s" : ""}`;
            cell.appendChild(dot);
          });
        })
        .catch((e) => {
          // Keep silent in UI; log for debugging
          console.warn("Calendar marks failed:", e);
        });

      // Auto-load selection
      if (current.getMonth() === today.getMonth() && current.getFullYear() === today.getFullYear()) {
        selectDate(today, true);
      } else {
        const firstUnlocked = new Date(current.getFullYear(), current.getMonth(), 1);
        if (firstUnlocked <= today) selectDate(firstUnlocked, true);
        else {
          dateDisplay.textContent = `${monthName.textContent} ${current.getFullYear()} (locked)`;
          topicsContainer.innerHTML =
            `<div class="empty locked">This month is in the future. Topics will unlock automatically when the day arrives.</div>`;
        }
      }
    }
  }
})();
