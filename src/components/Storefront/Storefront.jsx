import React, { useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import {
  FiArrowUpRight,
  FiChevronLeft,
  FiChevronRight,
  FiPause,
  FiPlay,
  FiSearch,
  FiSliders,
  FiX
} from 'react-icons/fi';

import { ShopContextData } from '../../Context/ShopContext';
import Item from '../Item/Item';

import hero from '../Assets/hero_image.png';
import men from '../Assets/product_15.png';
import kids from '../Assets/product_27.png';
import women from '../Assets/product_2.png';

// Collection categories

export const collections = [
  {
    key: 'women',
    title: 'Women',
    route: '/womens',
    image: women,
    subtitle: 'Everyday to occasion',
    theme: 'rose'
  },
  {
    key: 'men',
    title: 'Men',
    route: '/mens',
    image: men,
    subtitle: 'Find your everyday fit',
    theme: 'sage'
  },
  {
    key: 'kid',
    title: 'Kids',
    route: '/kids',
    image: kids,
    subtitle: 'Made for little adventures',
    theme: 'sand'
  }
];

// Hero slider data

const slides = [
  {
    label: 'THE NEW EDIT',
    title: 'Style starts\nwith you.',
    description: 'Discover your next favourite look, from everyday essentials to statement pieces.',
    image: hero,
    route: '/womens',
    cta: 'Explore the collection',
    theme: 'rose',
    alt: 'Fashion model in denim'
  },
  {
    label: 'MENSWEAR',
    title: 'Rethink your\neveryday.',
    description: 'Fresh shirts, easy layers and accessories for every kind of day.',
    image: men,
    route: '/mens',
    cta: 'Shop menswear',
    theme: 'sage',
    alt: 'Menswear collection'
  },
  {
    label: 'KIDS COLLECTION',
    title: 'Little looks.\nBig adventures.',
    description: 'Colourful finds for play, parties and everything in between.',
    image: kids,
    route: '/kids',
    cta: 'Shop kids',
    theme: 'sand',
    alt: 'Kids clothing collection'
  }
];

// Advanced product search

const aliases = {
  men: ['men', 'mens', 'man', 'male', 'menswear'],
  women: ['women', 'womens', 'woman', 'female', 'ladies', 'womenswear'],
  kid: ['kid', 'kids', 'child', 'children', 'boys', 'girls']
};

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
}

function matchesSearch(product, search) {
  const query = normalize(search);

  if (!query) {
    return true;
  }

  const words = query.split(/\s+/);

  return words.every(word => {
    // Exact category match

    const exactCategory = Object.keys(aliases).find(
      key => aliases[key].includes(word)
    );

    if (exactCategory) {
      return product.category === exactCategory;
    }

    // Partial category match

    const partialCategories = Object.keys(aliases).filter(
      key =>
        word.length >= 2 &&
        aliases[key].some(alias => alias.startsWith(word))
    );

    if (partialCategories.length > 0) {
      return partialCategories.includes(product.category);
    }

    // Product name match

    return normalize(product.name).includes(word);
  });
}

// Animated hero slider

export function HeroSlider() {
  const [index, setIndex] = useState(0);

  const [paused, setPaused] = useState(
    () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
  );

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (paused || hovered || focused) {
      return;
    }

    const timer = setInterval(() => {
      setIndex(i => (i + 1) % slides.length);
    }, 6500);

    return () => clearInterval(timer);

  }, [paused, hovered, focused]);

  const slide = slides[index];

  const step = n => {
    setIndex(i => (i + n + slides.length) % slides.length);
  };

  return (
    <section
      aria-label="Featured collections"
      aria-roledescription="carousel"
      className={'sf-hero ' + slide.theme}

      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}

      onFocus={() => setFocused(true)}

      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setFocused(false);
        }
      }}
    >

      <div key={index} className="sf-slide">

        <div className="sf-hero-copy">

          <p className="sf-eyebrow">
            {slide.label}
          </p>

          <h1>{slide.title}</h1>

          <p>{slide.description}</p>

          <Link className="sf-button" to={slide.route}>
            {slide.cta}
            <FiArrowUpRight />
          </Link>

        </div>

        <div
          className={
            'sf-hero-image ' +
            (index === 0 ? 'cutout' : 'portrait')
          }
        >
          <img src={slide.image} alt={slide.alt} />
        </div>

      </div>

      <div className="sf-slide-controls">

        <button
          aria-label="Previous slide"
          onClick={() => step(-1)}
        >
          <FiChevronLeft />
        </button>

        {slides.map((s, i) => (
          <button
            key={s.label}
            className={'sf-dot ' + (i === index ? 'active' : '')}
            aria-label={'Show ' + s.label}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => setIndex(i)}
          />
        ))}

        <button
          aria-label="Next slide"
          onClick={() => step(1)}
        >
          <FiChevronRight />
        </button>

        <button
          aria-label={
            paused ? 'Play slideshow' : 'Pause slideshow'
          }
          onClick={() => setPaused(p => !p)}
        >
          {paused ? <FiPlay /> : <FiPause />}
        </button>

      </div>

    </section>
  );
}

// Product grid

export function ProductGrid({ products }) {
  return (
    <div className="sf-grid">

      {products.map(p => (
        <Item key={p.id} {...p} />
      ))}

    </div>
  );
}

// Collection cards

export function CollectionTiles() {

  const { all_products } = useContext(ShopContextData);

  return (
    <section className="sf-section">

      <div className="sf-section-heading">
        <h2>Shop by collection</h2>
      </div>

      <div className="sf-collections">

        {collections.map(c => (

          <Link
            className={'sf-collection ' + c.theme}
            key={c.key}
            to={c.route}
          >

            <div>

              <h3>{c.title}</h3>

              <p>{c.subtitle}</p>

              <span>
                {
                  all_products.filter(
                    p => p.category === c.key
                  ).length
                } styles

                <FiArrowUpRight />
              </span>

            </div>

            <img src={c.image} alt="" />

          </Link>

        ))}

      </div>

    </section>
  );
}

// Product shelf

export function ProductShelf({ title, products, route }) {

  if (!products.length) {
    return null;
  }

  return (
    <section className="sf-section">

      <div className="sf-section-heading">

        <h2>{title}</h2>

        <Link to={route}>
          View all <FiArrowUpRight />
        </Link>

      </div>

      <ProductGrid products={products} />

    </section>
  );
}

// Main product catalog

export function Catalog({ category, searchPage = false }) {

  const {
    all_products,
    loading,
    catalogError
  } = useContext(ShopContextData);

  const location = useLocation();

  const urlQuery =
    new URLSearchParams(location.search).get('q') || '';

  const [search, setSearch] = useState(urlQuery);
  const [sort, setSort] = useState('newest');
  const [budget, setBudget] = useState('all');
  const [size, setSize] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [visible, setVisible] = useState(16);

  useEffect(() => {

    setSearch(urlQuery);
    setSize('all');
    setBudget('all');
    setSort('newest');
    setFilterCategory('all');
    setVisible(16);

  }, [category, urlQuery]);

  useEffect(() => {

    setVisible(16);

  }, [search, sort, budget, size, filterCategory]);

  const source = all_products.filter(
    p => !category || p.category === category
  );

  const sizes = [
    ...new Set(
      source.flatMap(p => p.sizes || [])
    )
  ];

  const query = search.trim().toLowerCase();

  // Apply advanced search and filters

  const results = source.filter(p =>

    matchesSearch(p, search) &&

    (budget === 'all' ||
      p.new_price <= Number(budget)) &&

    (size === 'all' ||
      (p.sizes || []).includes(size)) &&

    (filterCategory === 'all' ||
      p.category === filterCategory)

  );

  // Product sorting

  results.sort((a, b) => {

    if (sort === 'asc') {
      return a.new_price - b.new_price;
    }

    if (sort === 'desc') {
      return b.new_price - a.new_price;
    }

    if (sort === 'discount') {

      const discountA =
        1 - a.new_price / Math.max(a.old_price, 1);

      const discountB =
        1 - b.new_price / Math.max(b.old_price, 1);

      return discountB - discountA;
    }

    return b.id - a.id;

  });

  const reset = () => {

    setSearch('');
    setSort('newest');
    setBudget('all');
    setSize('all');
    setFilterCategory('all');
    setVisible(16);

  };

  const info = collections.find(
    c => c.key === category
  );

  return (

    <main className="sf-shell sf-catalog">

      {info ? (

        <div className={'sf-category-banner ' + info.theme}>

          <div>

            <Link to="/">Home</Link>

            <span> / {info.title}</span>

            <h1>
              {info.key === 'kid'
                ? 'Kids'
                : info.title + "'s"} collection
            </h1>

            <p>{info.subtitle}.</p>

          </div>

          <img src={info.image} alt="" />

        </div>

      ) : (

        <div className="sf-catalog-title">

          <h1>
            {searchPage ? 'Search & discover' : 'All products'}
          </h1>

          <p>
            {query
              ? 'Results for “' + search + '”'
              : 'Explore the full ShopCart catalog.'}
          </p>

        </div>

      )}

      {/* Search and filters */}

      <div className="sf-filterbar">

        <div className="sf-filter-label">
          <FiSliders /> Filters
        </div>

        <label className="sf-searchfield">

          <FiSearch />

          <input
            aria-label="Search products"
            placeholder="Search clothes, shoes, bags..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {search && (

            <button
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <FiX />
            </button>

          )}

        </label>

        {!category && (

          <label>

            Collection

            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
            >

              <option value="all">All</option>

              {collections.map(c => (
                <option key={c.key} value={c.key}>
                  {c.title}
                </option>
              ))}

            </select>

          </label>

        )}

        <label>

          Price

          <select
            value={budget}
            onChange={e => setBudget(e.target.value)}
          >

            <option value="all">Any price</option>
            <option value="500">Under ₹500</option>
            <option value="1000">Under ₹1,000</option>
            <option value="2000">Under ₹2,000</option>
            <option value="5000">Under ₹5,000</option>

          </select>

        </label>

        <label>

          Size

          <select
            value={size}
            onChange={e => setSize(e.target.value)}
          >

            <option value="all">Any size</option>

            {sizes.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}

          </select>

        </label>

        <label>

          Sort by

          <select
            value={sort}
            onChange={e => setSort(e.target.value)}
          >

            <option value="newest">Newest</option>
            <option value="asc">Price low to high</option>
            <option value="desc">Price high to low</option>
            <option value="discount">Discount</option>

          </select>

        </label>

        <button
          className="sf-text-button"
          onClick={reset}
        >
          Reset
        </button>

      </div>

      {/* Product count */}

      <div className="sf-results" role="status">

        {loading
          ? 'Loading products…'
          : results.length + ' products found'}

      </div>

      {/* Loading and results */}

      {loading ? (

        <div className="sf-grid">

          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="sf-skeleton" />
          ))}

        </div>

      ) : results.length ? (

        <>

          <ProductGrid
            products={results.slice(0, visible)}
          />

          {visible < results.length && (

            <button
              className="sf-load"
              onClick={() => setVisible(n => n + 16)}
            >

              Load more products
              ({results.length - visible} remaining)

            </button>

          )}

        </>

      ) : (

        <div className="sf-empty">

          <h2>
            {catalogError
              ? 'Catalog unavailable'
              : 'No matching items'}
          </h2>

          <p>
            {catalogError
              ? 'Please try refreshing after the API is available.'
              : 'Try a different search or reset your filters.'}
          </p>

          <button
            className="sf-button"
            onClick={
              catalogError
                ? () => window.location.reload()
                : reset
            }
          >
            {catalogError ? 'Refresh' : 'Reset filters'}
          </button>

        </div>

      )}

    </main>

  );
}