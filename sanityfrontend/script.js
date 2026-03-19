/* ========================================
   INKWELL BLOG - Interactions & Scripts
   ======================================== */

import { client } from "../contentful/client.js";

function formatDate(dateValue) {
    if (!dateValue) return "Unpublished";
    return new Date(dateValue).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

function getField(fields, keys) {
    for (const key of keys) {
        if (fields[key] !== undefined && fields[key] !== null && fields[key] !== "") {
            return fields[key];
        }
    }
    return "";
}

function normalizeUrl(url) {
    if (!url) return "";
    if (url.startsWith("//")) return `https:${url}`;
    return url;
}

function buildAssetMap(includes) {
    const map = new Map();
    const assets = includes?.Asset || [];
    for (const asset of assets) {
        if (asset?.sys?.id) map.set(asset.sys.id, asset);
    }
    return map;
}

function getAssetUrl(imageField, assetMap) {
    if (!imageField) return "";

    if (typeof imageField === "string") {
        return normalizeUrl(imageField);
    }

    if (imageField?.fields?.file?.url) {
        return normalizeUrl(imageField.fields.file.url);
    }

    const linkedId = imageField?.sys?.id;
    if (linkedId && assetMap.has(linkedId)) {
        const linked = assetMap.get(linkedId);
        return normalizeUrl(linked?.fields?.file?.url || "");
    }

    return "";
}

function mapContentfulItems(response) {
    const items = response?.items || [];
    const assetMap = buildAssetMap(response?.includes);

    return items.map((item) => {
        const fields = item.fields || {};
        const title = getField(fields, ["displatTitle", "displayTitle", "blogName", "title"]);
        const description = getField(fields, ["description", "excerpt", "summary"]);
        const publishedDate = getField(fields, ["publishedDate", "publishDate", "date"]);
        const blogId = getField(fields, ["blogid", "blogId", "slug"]);
        const coverImage = getField(fields, ["coverImage", "coverimage", "image"]);

        return {
            id: blogId || item.sys?.id || "",
            title: title || "Untitled",
            excerpt: description || "",
            publishedAt: publishedDate || "",
            category: "General",
            author: "Contentful",
            imageUrl: getAssetUrl(coverImage, assetMap)
        };
    });
}

function renderContentfulPosts(posts) {
    const target = document.getElementById("supabase-posts-grid");
    if (!target) return;

    if (!client.isConfigured) {
        target.innerHTML = `<p class="blog-card-excerpt">Contentful is not configured. Check <code>VITE_space</code> and <code>VITE_AccessToken</code> in <code>.env.local</code>.</p>`;
        return;
    }

    if (!posts.length) {
        target.innerHTML = `<p class="blog-card-excerpt">No posts found in Contentful.</p>`;
        return;
    }

    target.innerHTML = posts.map((post) => `
        <article class="blog-card" data-category="${(post.category || "").toLowerCase()}">
            <div class="blog-card-image">
                <img src="${post.imageUrl || "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=600&q=80"}" alt="${post.title || "Blog cover"}">
                <span class="post-category">${post.category || "General"}</span>
            </div>
            <div class="blog-card-body">
                <div class="post-meta">
                    <span>${formatDate(post.publishedAt)}</span>
                    <span>-</span>
                    <span>${post.author || "Unknown author"}</span>
                </div>
                <h2 class="blog-card-title">${post.title || "Untitled"}</h2>
                <p class="blog-card-excerpt">${post.excerpt || ""}</p>
                <div class="blog-card-footer">
                    <a href="${post.id ? `singleblog.html?id=${encodeURIComponent(post.id)}` : "#"}" class="read-more">Read <span class="arrow">-></span></a>
                </div>
            </div>
        </article>
    `).join("");
}

async function loadContentfulPosts() {
    const target = document.getElementById("supabase-posts-grid");
    if (!target) return;

    try {
        const response = await client.getEntries({
            content_type: "Blog",
            limit: 6
        });
        const posts = mapContentfulItems(response);
        renderContentfulPosts(posts);
    } catch (error) {
        console.error("Failed to fetch Contentful posts:", error);
        target.innerHTML = `<p class="blog-card-excerpt">Could not load Contentful posts. Verify Space, token, and content type ID.</p>`;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadContentfulPosts();

    const navbar = document.getElementById("navbar");

    const handleScroll = () => {
        if (window.scrollY > 60) {
            navbar?.classList.add("scrolled");
        } else {
            navbar?.classList.remove("scrolled");
        }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            menuToggle.classList.toggle("active");
            navLinks.classList.toggle("open");
        });

        navLinks.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                menuToggle.classList.remove("active");
                navLinks.classList.remove("open");
            });
        });
    }

    const counters = document.querySelectorAll("[data-count]");

    const animateCounter = (el) => {
        const target = parseInt(el.dataset.count, 10);
        const duration = 2000;
        const start = performance.now();

        const step = (now) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 4);
            el.textContent = Math.floor(ease * target);

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                el.textContent = target;
            }
        };

        requestAnimationFrame(step);
    };

    if (counters.length > 0) {
        const counterObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    counterObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        counters.forEach((c) => counterObserver.observe(c));
    }

    const revealElements = document.querySelectorAll(".featured-card, .post-card, .newsletter-card, .about-grid, .blog-card");
    revealElements.forEach((el) => el.classList.add("reveal"));

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.classList.add("visible");
                }, index * 100);
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });

    revealElements.forEach((el) => revealObserver.observe(el));

    const filterBtns = document.querySelectorAll(".filter-btn");
    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");

            const category = btn.dataset.category;
            const blogCards = document.querySelectorAll(".blog-card[data-category]");

            blogCards.forEach((card) => {
                if (category === "all" || card.dataset.category === category) {
                    card.classList.remove("hidden");
                    card.classList.remove("visible");
                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            card.classList.add("visible");
                        });
                    });
                } else {
                    card.classList.add("hidden");
                }
            });
        });
    });

    const newsletterForm = document.getElementById("newsletter-form");
    if (newsletterForm) {
        newsletterForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const emailInput = document.getElementById("email-input");
            const btn = document.getElementById("subscribe-btn");

            if (emailInput && emailInput.value && btn) {
                btn.textContent = "Subscribed!";
                btn.style.pointerEvents = "none";
                emailInput.value = "";
                emailInput.disabled = true;

                setTimeout(() => {
                    btn.textContent = "Subscribe";
                    btn.style.pointerEvents = "";
                    emailInput.disabled = false;
                }, 3000);
            }
        });
    }

    const shapes = document.querySelectorAll(".shape");
    if (shapes.length > 0) {
        window.addEventListener("mousemove", (e) => {
            const x = (e.clientX / window.innerWidth - 0.5) * 2;
            const y = (e.clientY / window.innerHeight - 0.5) * 2;

            shapes.forEach((shape, i) => {
                const speed = (i + 1) * 8;
                shape.style.transform = `translate(${x * speed}px, ${y * speed}px)`;
            });
        }, { passive: true });
    }
});
