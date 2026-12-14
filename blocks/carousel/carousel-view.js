function updateActiveSlide(slide) {
  const block = slide.closest('.carousel');
  const slideIndex = parseInt(slide.dataset.slideIndex, 10);
  block.dataset.activeSlide = slideIndex;

  const slides = block.querySelectorAll('.carousel-slide');

  slides.forEach((aSlide, idx) => {
    aSlide.setAttribute('aria-hidden', idx !== slideIndex);
    aSlide.querySelectorAll('a').forEach((link) => {
      if (idx !== slideIndex) {
        link.setAttribute('tabindex', '-1');
      } else {
        link.removeAttribute('tabindex');
      }
    });
  });

  const indicators = block.querySelectorAll('.carousel-slide-indicator');
  indicators.forEach((indicator, idx) => {
    if (idx !== slideIndex) {
      indicator.querySelector('button').removeAttribute('disabled');
    } else {
      indicator.querySelector('button').setAttribute('disabled', 'true');
    }
  });
}

export function showSlide(block, slideIndex = 0) {
  const slides = block.querySelectorAll('.carousel-slide');
  let realSlideIndex = slideIndex < 0 ? slides.length - 1 : slideIndex;
  if (slideIndex >= slides.length) realSlideIndex = 0;
  const activeSlide = slides[realSlideIndex];

  activeSlide
    .querySelectorAll('a')
    .forEach((link) => link.removeAttribute('tabindex'));
  block.querySelector('.carousel-slides').scrollTo({
    top: 0,
    left: activeSlide.offsetLeft,
    behavior: 'smooth',
  });
}

function bindEvents(block) {
  const slideIndicators = block.querySelector('.carousel-slide-indicators');
  if (!slideIndicators) return;

  slideIndicators.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', (e) => {
      const slideIndicator = e.currentTarget.parentElement;
      showSlide(block, parseInt(slideIndicator.dataset.targetSlide, 10));
    });
  });

  const slideObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) updateActiveSlide(entry.target);
      });
    },
    { threshold: 0.5 },
  );
  block.querySelectorAll('.carousel-slide').forEach((slide) => {
    slideObserver.observe(slide);
  });
}

function startAutoplay(block, interval = 6000) {
  const slides = block.querySelectorAll('.carousel-slide');

  if (slides.length < 2) return;
  let currentIndex = parseInt(block.dataset.activeSlide || '0', 10);
  setInterval(() => {
    const nextIndex = (currentIndex + 1) % slides.length;
    showSlide(block, nextIndex);
    currentIndex = nextIndex;
  }, interval);
}

function bindStorefrontHero(block, slides, { autoplay = true, intervalMs = 6500 }) {
  const controls = document.createElement('div');
  controls.className = 'storefront-hero-controls';
  controls.innerHTML = `
    <button type="button" class="storefront-hero-prev" aria-label="Previous slide"></button>
    <button type="button" class="storefront-hero-next" aria-label="Next slide"></button>
    <button type="button" class="storefront-hero-rotation"></button>
    <span class="storefront-hero-count" aria-hidden="true"></span>
  `;
  block.append(controls);

  const [previous, next, rotation] = controls.querySelectorAll('button');
  const count = controls.querySelector('.storefront-hero-count');
  const slidesWrapper = block.querySelector('.carousel-slides');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let playing = autoplay && !reducedMotion.matches;

  function show(index) {
    active = (index + slides.length) % slides.length;
    updateActiveSlide(slides[active]);
    slides.forEach((slide, i) => { slide.inert = i !== active; });
    count.textContent = `${active + 1} / ${slides.length}`;
  }

  function setPlaying(value) {
    playing = value;
    rotation.textContent = value ? 'Pause' : 'Play';
    rotation.setAttribute('aria-label', value ? 'Pause slideshow' : 'Play slideshow');
    slidesWrapper.setAttribute('aria-live', value ? 'off' : 'polite');
  }

  function navigate(offset) {
    setPlaying(false);
    show(active + offset);
  }

  previous.addEventListener('click', () => navigate(-1));
  next.addEventListener('click', () => navigate(1));
  rotation.addEventListener('click', () => setPlaying(!playing));
  block.addEventListener('focusin', (event) => {
    if (event.target !== rotation) setPlaying(false);
  });
  const onMotionChange = (event) => {
    if (event.matches) setPlaying(false);
  };
  reducedMotion.addEventListener('change', onMotionChange);

  show(0);
  setPlaying(playing);
  const timer = window.setInterval(() => {
    if (!block.isConnected) {
      window.clearInterval(timer);
      reducedMotion.removeEventListener('change', onMotionChange);
    } else if (playing && !document.hidden && !block.matches(':hover')) show(active + 1);
  }, intervalMs);
}

function createSlide(row, slideIndex, carouselId) {
  const slide = document.createElement('li');
  slide.dataset.slideIndex = slideIndex;
  slide.setAttribute('id', `carousel-${carouselId}-slide-${slideIndex}`);
  slide.classList.add('carousel-slide');

  row.querySelectorAll(':scope > div').forEach((column, colIdx) => {
    column.classList.add(
      `carousel-slide-${colIdx === 0 ? 'image' : 'content'}`,
    );
    slide.append(column);
  });

  const labeledBy = slide.querySelector('h1, h2, h3, h4, h5, h6');
  if (labeledBy) {
    if (!labeledBy.id) labeledBy.id = `${slide.id}-title`;
    slide.setAttribute('aria-labelledby', labeledBy.id);
  }

  return slide;
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

let carouselId = 0;
export function decorateCarousel(block, placeholders = {}, heroOptions = {}) {
  carouselId += 1;
  block.setAttribute('id', `carousel-${carouselId}`);
  const rows = Array.from(block.querySelectorAll(':scope > div'));
  const isSingleSlide = rows.length < 2;
  const isStorefrontHero = block.classList.contains('storefront-hero');

  block.setAttribute('role', 'region');
  block.setAttribute(
    'aria-roledescription',
    placeholders.carousel || 'Carousel',
  );

  const container = document.createElement('div');
  container.classList.add('carousel-slides-container');

  const slidesWrapper = document.createElement('ul');
  slidesWrapper.classList.add('carousel-slides');
  block.prepend(slidesWrapper);

  let slideIndicators;
  if (!isSingleSlide && !isStorefrontHero) {
    const slideIndicatorsNav = document.createElement('nav');
    slideIndicatorsNav.setAttribute(
      'aria-label',
      placeholders.carouselSlideControls || 'Carousel Slide Controls',
    );
    slideIndicators = document.createElement('ol');
    slideIndicators.classList.add('carousel-slide-indicators');
    slideIndicatorsNav.append(slideIndicators);
    block.append(slideIndicatorsNav);
  }

  if (!isStorefrontHero) shuffleArray(rows);

  rows.forEach((row, idx) => {
    const slide = createSlide(row, idx, carouselId);
    slidesWrapper.append(slide);

    if (slideIndicators) {
      const indicator = document.createElement('li');
      indicator.classList.add('carousel-slide-indicator');
      indicator.dataset.targetSlide = idx;
      indicator.innerHTML = `<button type="button" aria-label="${
        placeholders.showSlide || 'Show Slide'
      } ${idx + 1} ${placeholders.of || 'of'} ${rows.length}"></button>`;
      slideIndicators.append(indicator);
    }
    row.remove();
  });

  container.append(slidesWrapper);
  block.prepend(container);
  if (!isSingleSlide && isStorefrontHero) {
    block.setAttribute('aria-label', 'Featured equipment');
    bindStorefrontHero(block, [...slidesWrapper.children], heroOptions);
  } else if (!isSingleSlide) {
    bindEvents(block);
    startAutoplay(block);
  } else if (isStorefrontHero && slidesWrapper.firstElementChild) {
    updateActiveSlide(slidesWrapper.firstElementChild);
  }
}
