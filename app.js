(function () {
  const TOTAL_CHAPTERS_PER_EPISODE = 10;

  const state = {
    epIdx: 0,
    chIdx: 0
  };

  const $ = (id) => document.getElementById(id);
  const elPage = $("page");
  const elBody = $("page-body");
  const elTitle = $("ch-title");
  const elTag = $("ep-tag");
  const elChNum = $("ch-num");
  const elEpLabel = $("ep-label");
  const elChCounter = $("ch-counter");
  const elProgress = $("progress-fill");
  const elPrev = $("prev-btn");
  const elNext = $("next-btn");
  const elFooter = $("page-footer");
  const elNav = $("ep-nav");
  const elDrawer = $("drawer");
  const elBackdrop = $("drawer-backdrop");

  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // 단순 마크다운 → HTML
  function renderMarkdown(src) {
    const blocks = src.split(/\n\n+/);
    const out = [];
    for (let block of blocks) {
      block = block.trim();
      if (!block) continue;

      // 구분선
      if (/^---+$/.test(block)) {
        out.push("<hr />");
        continue;
      }

      // 풀쿼트 (>>> 로 시작하는 모든 줄을 합침)
      if (block.startsWith(">>>")) {
        const text = block
          .split("\n")
          .map((l) => l.replace(/^>>>\s?/, ""))
          .join("<br />");
        out.push(`<div class="pullquote">${inline(text)}</div>`);
        continue;
      }

      // 인용 (> 로 시작하는 줄들)
      if (block.startsWith(">")) {
        const text = block
          .split("\n")
          .map((l) => l.replace(/^>\s?/, ""))
          .join("<br />");
        out.push(`<blockquote>${inline(text)}</blockquote>`);
        continue;
      }

      // 일반 문단
      out.push(`<p>${inline(block.replace(/\n/g, "<br />"))}</p>`);
    }
    return out.join("\n");
  }

  function inline(text) {
    // 먼저 escape는 풀쿼트/인용 분기에서는 이미 안 했고, 여기서 한 번 처리
    let s = escapeHtml(text);
    // **bold**
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return s;
  }

  function totalUnlockedChapters() {
    return EPISODES.filter((e) => !e.locked).reduce(
      (n, e) => n + (e.chapters ? e.chapters.length : 0),
      0
    );
  }

  function render() {
    const ep = EPISODES[state.epIdx];
    const ch = ep.chapters && ep.chapters[state.chIdx];

    elPage.classList.add("fade-out");

    setTimeout(() => {
      if (!ch) {
        elTag.textContent = `${ep.id}편 · ${ep.title}`;
        elTitle.textContent = ep.title;
        elChNum.textContent = "준비 중";
        elBody.innerHTML = `
          <p style="text-align:center; color:var(--muted); padding:40px 0;">
            이 편은 아직 준비 중입니다.<br />
            1편 1화를 먼저 확인해 주세요.
          </p>`;
        elFooter.innerHTML = "";
      } else {
        elTag.textContent = `${ep.id}편 · ${ep.title}`;
        elTitle.textContent = ch.title;
        elChNum.textContent = `${state.chIdx + 1}화`;
        elBody.innerHTML = renderMarkdown(ch.body);
        if (ch.nextPreview) {
          elFooter.innerHTML = `
            <div class="next-preview">
              <div class="next-preview-label">다음 화 예고</div>
              <h3 class="next-preview-title">${escapeHtml(ch.nextPreview.title)}</h3>
              <p class="next-preview-desc">${escapeHtml(ch.nextPreview.desc)}</p>
            </div>`;
        } else {
          elFooter.innerHTML = "";
        }
      }

      // 헤더
      elEpLabel.textContent = `${ep.id}편 · ${ep.title}`;
      const chCount = (ep.chapters && ep.chapters.length) || 0;
      const chTotal = TOTAL_CHAPTERS_PER_EPISODE;
      elChCounter.textContent = ch ? `${state.chIdx + 1} / ${chTotal}` : "준비 중";

      // 진행률 (해당 편 내에서)
      const pct = ch ? ((state.chIdx + 1) / chTotal) * 100 : 0;
      elProgress.style.width = pct + "%";

      // prev/next 활성화
      elPrev.disabled = state.epIdx === 0 && state.chIdx === 0;
      const isLastChapter =
        state.chIdx >= (chCount - 1) && state.epIdx >= EPISODES.length - 1;
      elNext.disabled = isLastChapter;

      // 사이드바 active 상태
      renderNav();

      window.scrollTo({ top: 0, behavior: "smooth" });
      elPage.classList.remove("fade-out");
    }, 200);
  }

  function renderNav() {
    elNav.innerHTML = EPISODES.map((ep, i) => {
      const cls = [
        "ep-item",
        ep.locked ? "locked" : "",
        i === state.epIdx ? "active" : ""
      ]
        .filter(Boolean)
        .join(" ");
      return `
        <button class="${cls}" data-ep="${i}">
          <span class="ep-num">${ep.id}편</span>
          <span class="ep-name">${escapeHtml(ep.title)}</span>
          <span class="ep-sub">${escapeHtml(ep.subtitle)}</span>
        </button>`;
    }).join("");

    elNav.querySelectorAll(".ep-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = parseInt(btn.dataset.ep, 10);
        const ep = EPISODES[i];
        if (ep.locked) {
          alert("이 편은 아직 준비 중입니다.");
          return;
        }
        state.epIdx = i;
        state.chIdx = 0;
        closeDrawer();
        render();
      });
    });
  }

  function next() {
    const ep = EPISODES[state.epIdx];
    const chCount = (ep.chapters && ep.chapters.length) || 0;
    if (state.chIdx < chCount - 1) {
      state.chIdx++;
    } else if (state.epIdx < EPISODES.length - 1) {
      state.epIdx++;
      state.chIdx = 0;
    }
    render();
  }

  function prev() {
    if (state.chIdx > 0) {
      state.chIdx--;
    } else if (state.epIdx > 0) {
      state.epIdx--;
      const prevEp = EPISODES[state.epIdx];
      state.chIdx = Math.max(0, ((prevEp.chapters && prevEp.chapters.length) || 1) - 1);
    }
    render();
  }

  function openDrawer() {
    elDrawer.classList.add("open");
    elBackdrop.classList.add("open");
    elDrawer.setAttribute("aria-hidden", "false");
  }

  function closeDrawer() {
    elDrawer.classList.remove("open");
    elBackdrop.classList.remove("open");
    elDrawer.setAttribute("aria-hidden", "true");
  }

  // 이벤트
  $("next-btn").addEventListener("click", next);
  $("prev-btn").addEventListener("click", prev);
  $("menu-btn").addEventListener("click", openDrawer);
  $("drawer-close").addEventListener("click", closeDrawer);
  elBackdrop.addEventListener("click", closeDrawer);

  // 키보드 ← →
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") prev();
    if (e.key === "Escape") closeDrawer();
  });

  // 초기 렌더
  render();
})();
