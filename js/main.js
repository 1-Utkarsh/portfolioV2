const greeting = "Howdy! Welcome to my portfolio.";
      const typewriter = document.querySelector("#typewriter");
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      const loaderLabel = document.querySelector(".loader-percent");
      const curtain = document.querySelector(".curtain");

      const startOpening = () => {
        document.body.classList.remove("is-loading");
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            document.body.classList.add("is-opening");
          });
        });
      };

      const startTypewriter = () => {
        const type = (index = 0) => {
          typewriter.textContent = greeting.slice(0, index);
          if (index < greeting.length) {
            window.setTimeout(() => type(index + 1), 74);
          } else {
            window.setTimeout(erase, 2300);
          }
        };

        const erase = (index = greeting.length) => {
          typewriter.textContent = greeting.slice(0, index);
          if (index > 0) {
            window.setTimeout(() => erase(index - 1), 32);
          } else {
            window.setTimeout(() => type(), 550);
          }
        };

        window.setTimeout(() => type(), 1700);
      };

      // Resolves once every first-viewport asset is ready; reports progress 0-1 per asset.
      const loadFirstViewport = (onProgress) => {
        const heroVideo = document.querySelector(".hero-video");
        const portrait = document.querySelector(".portrait-frame img");
        const progress = { fonts: 0, portrait: 0, video: 0 };
        const report = () => {
          const total = (progress.fonts + progress.portrait + progress.video) / 3;
          onProgress(total);
        };

        const fontsReady = (document.fonts?.ready ?? Promise.resolve()).then(
          () => {
            progress.fonts = 1;
            report();
          },
        );

        const portraitReady = new Promise((resolve) => {
          const done = () => {
            progress.portrait = 1;
            report();
            resolve();
          };
          if (!portrait) return done();
          if (portrait.complete && portrait.naturalWidth) return done();
          portrait.addEventListener("load", done, { once: true });
          portrait.addEventListener("error", done, { once: true });
        });

        const videoReady = new Promise((resolve) => {
          if (!heroVideo) {
            progress.video = 1;
            return resolve();
          }
          const done = () => {
            progress.video = 1;
            report();
            resolve();
          };
          const update = () => {
            if (heroVideo.readyState >= 3) return done();
            const { buffered, duration } = heroVideo;
            if (buffered.length && duration) {
              progress.video = Math.min(
                0.98,
                buffered.end(buffered.length - 1) / Math.min(duration, 6),
              );
              report();
            }
          };
          if (heroVideo.readyState >= 3) return done();
          heroVideo.addEventListener("canplay", done, { once: true });
          heroVideo.addEventListener("error", done, { once: true });
          heroVideo.addEventListener("progress", update);
          heroVideo.addEventListener("loadedmetadata", update);
        });

        const failsafe = new Promise((resolve) => window.setTimeout(resolve, 25000));
        return Promise.race([
          Promise.all([fontsReady, portraitReady, videoReady]),
          failsafe,
        ]);
      };

      if (prefersReducedMotion || !curtain) {
        document.body.classList.add("is-opening");
        typewriter.textContent = greeting;
      } else {
        document.body.classList.add("is-loading");
        window.scrollTo(0, 0);

        let shown = 0;
        let target = 0;
        const tick = () => {
          shown += (target - shown) * 0.12;
          const value = Math.round(shown);
          document.documentElement.style.setProperty("--loader-progress", shown);
          if (loaderLabel) loaderLabel.textContent = `${value}%`;
          if (!document.body.classList.contains("is-opening")) {
            window.requestAnimationFrame(tick);
          }
        };
        window.requestAnimationFrame(tick);

        const minimumDisplay = new Promise((resolve) =>
          window.setTimeout(resolve, 900),
        );
        loadFirstViewport((fraction) => {
          target = Math.max(target, fraction * 100);
        }).then(async () => {
          target = 100;
          await minimumDisplay;
          await new Promise((resolve) => window.setTimeout(resolve, 450));
          startOpening();
          startTypewriter();
        });
      }

      const experienceSection = document.querySelector("#experience");
      const experienceStage = document.querySelector("#experience-stage");
      const experienceRing = document.querySelector("#experience-ring");
      const experienceCards = Array.from(
        document.querySelectorAll(".experience-card"),
      );
      const spinToggle = document.querySelector("#spin-toggle");
      const experienceOverlay = document.querySelector("#experience-overlay");
      const experienceClose = document.querySelector("#experience-close");
      const detailRole = document.querySelector("#detail-role");
      const detailCompany = document.querySelector("#detail-company");
      const detailPeriod = document.querySelector("#detail-period");
      const detailTagline = document.querySelector("#detail-tagline");
      const detailContent = document.querySelector("#detail-content");
      const hero = document.querySelector(".hero");

      let ringRotation = 0;
      let lastFrameTime = 0;
      let isSectionVisible = false;
      let isHoverPaused = false;
      let isFocusPaused = false;
      let isManuallyPaused = false;
      let isDragging = false;
      let isDetailOpen = false;
      let activePointerId = null;
      let dragStartX = 0;
      let dragStartRotation = 0;
      let dragMoved = false;
      let suppressClickUntil = 0;
      let resumeAfter = 0;
      let previouslyFocusedCard = null;

      const findCardAtPoint = (x, y) => {
        let nearestCard = null;
        let nearestDistance = Infinity;
        let nearestFacing = -Infinity;

        experienceCards.forEach((card, index) => {
          const facing = Math.cos(
            ((ringRotation - index * 90) * Math.PI) / 180,
          );

          const bounds = card.getBoundingClientRect();
          if (
            x < bounds.left ||
            x > bounds.right ||
            y < bounds.top ||
            y > bounds.bottom
          ) {
            return;
          }

          const distance =
            (x - (bounds.left + bounds.width / 2)) ** 2 +
            (y - (bounds.top + bounds.height / 2)) ** 2;
          if (
            facing > nearestFacing ||
            (facing === nearestFacing && distance < nearestDistance)
          ) {
            nearestCard = card;
            nearestDistance = distance;
            nearestFacing = facing;
          }
        });

        return nearestCard;
      };

      const renderRing = () => {
        experienceRing.style.transform = `rotateY(${ringRotation}deg)`;
      };

      const animateRing = (time) => {
        const elapsed = lastFrameTime
          ? Math.min(time - lastFrameTime, 50)
          : 0;
        lastFrameTime = time;

        if (
          !prefersReducedMotion &&
          isSectionVisible &&
          !document.hidden &&
          !isHoverPaused &&
          !isFocusPaused &&
          !isManuallyPaused &&
          !isDragging &&
          !isDetailOpen &&
          time >= resumeAfter
        ) {
          ringRotation = (ringRotation - elapsed * 0.008) % 360;
          renderRing();
        }

        window.requestAnimationFrame(animateRing);
      };

      const recommendationsSection = document.querySelector(
        "#recommendations",
      );
      const recommendationSlides = Array.from(
        document.querySelectorAll(".recommendation-slide"),
      );
      const recommendationIndex = document.querySelector(
        "#recommendation-index",
      );
      const recommendationPrev = document.querySelector(
        "#recommendation-prev",
      );
      const recommendationNext = document.querySelector(
        "#recommendation-next",
      );

      if (
        recommendationsSection &&
        recommendationSlides.length &&
        recommendationIndex &&
        recommendationPrev &&
        recommendationNext
      ) {
        let activeRecommendation = 0;
        let recommendationTimer = null;
        let recommendationTransitioning = false;

        recommendationSlides.forEach((slide, index) => {
          slide.hidden = index !== 0;
          slide.classList.toggle("is-active", index === 0);
        });

        const showRecommendation = (nextIndex) => {
          if (recommendationTransitioning) return;
          const normalizedIndex =
            (nextIndex + recommendationSlides.length) %
            recommendationSlides.length;
          if (normalizedIndex === activeRecommendation) return;

          recommendationTransitioning = true;
          const current = recommendationSlides[activeRecommendation];
          const next = recommendationSlides[normalizedIndex];

          current.classList.remove("is-active");
          current.hidden = true;
          next.hidden = false;
          next.classList.remove("is-active", "is-leaving");

          if (prefersReducedMotion) {
            next.classList.add("is-active");
            recommendationTransitioning = false;
          } else {
            window.requestAnimationFrame(() => {
              next.classList.add("is-active");
              window.setTimeout(() => {
                recommendationTransitioning = false;
              }, 560);
            });
          }

          activeRecommendation = normalizedIndex;
          recommendationIndex.textContent = String(
            activeRecommendation + 1,
          ).padStart(2, "0");
        };

        const stopRecommendationTimer = () => {
          if (recommendationTimer) {
            window.clearInterval(recommendationTimer);
            recommendationTimer = null;
          }
        };

        const startRecommendationTimer = () => {
          stopRecommendationTimer();
          if (!prefersReducedMotion && !document.hidden) {
            recommendationTimer = window.setInterval(() => {
              showRecommendation(activeRecommendation + 1);
            }, 7000);
          }
        };

        recommendationPrev.addEventListener("click", () => {
          showRecommendation(activeRecommendation - 1);
          startRecommendationTimer();
        });
        recommendationNext.addEventListener("click", () => {
          showRecommendation(activeRecommendation + 1);
          startRecommendationTimer();
        });

        if ("IntersectionObserver" in window) {
          const recommendationsObserver = new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting) {
                recommendationsSection.classList.add("is-visible");
                startRecommendationTimer();
              } else {
                stopRecommendationTimer();
              }
            },
            { threshold: 0.22 },
          );
          recommendationsObserver.observe(recommendationsSection);
        } else {
          recommendationsSection.classList.add("is-visible");
          startRecommendationTimer();
        }

        document.addEventListener("visibilitychange", () => {
          if (document.hidden) {
            stopRecommendationTimer();
          } else if (
            recommendationsSection.classList.contains("is-visible")
          ) {
            startRecommendationTimer();
          }
        });
      }

      const closeDetails = () => {
        if (!isDetailOpen) return;

        isDetailOpen = false;
        experienceOverlay.classList.remove("is-open");
        experienceOverlay.setAttribute("aria-hidden", "true");
        experienceSection.inert = false;
        hero.inert = false;
        document.body.classList.remove("experience-dialog-open");

        if (previouslyFocusedCard) {
          previouslyFocusedCard.focus({ preventScroll: true });
        }
      };

      const openDetails = (card) => {
        const experienceId = card.dataset.experience;
        const template = document.querySelector(
          `#experience-detail-${experienceId}`,
        );
        if (!template) return;

        previouslyFocusedCard = card;
        detailRole.textContent = card.querySelector(".card-role").textContent;
        detailCompany.textContent =
          card.querySelector(".card-company").textContent.trim();
        detailPeriod.textContent =
          card.querySelector(".card-period").textContent;
        detailTagline.textContent =
          card.querySelector(".card-tagline").textContent;
        detailContent.replaceChildren(template.content.cloneNode(true));

        isDetailOpen = true;
        document.body.classList.add("experience-dialog-open");
        experienceOverlay.setAttribute("aria-hidden", "false");
        experienceOverlay.classList.add("is-open");
        experienceSection.inert = true;
        hero.inert = true;
        window.setTimeout(() => experienceClose.focus(), 0);
      };

      experienceCards.forEach((card) => {
        if (!card.querySelector(".biscuit-edge")) {
          card.insertAdjacentHTML(
            "beforeend",
            '<span class="biscuit-edge biscuit-edge-right" aria-hidden="true"></span><span class="biscuit-edge biscuit-edge-left" aria-hidden="true"></span><span class="biscuit-edge biscuit-edge-top" aria-hidden="true"></span><span class="biscuit-edge biscuit-edge-bottom" aria-hidden="true"></span>',
          );
        }
        card.addEventListener("pointerenter", (event) => {
          if (event.pointerType === "mouse") isHoverPaused = true;
        });
        card.addEventListener("pointerleave", (event) => {
          if (event.pointerType === "mouse") isHoverPaused = false;
        });
        card.addEventListener("focus", () => {
          isFocusPaused = true;
          if (card.matches(":focus-visible")) {
            ringRotation = experienceCards.indexOf(card) * 90;
            renderRing();
          }
        });
        card.addEventListener("blur", () => {
          window.requestAnimationFrame(() => {
            isFocusPaused = experienceCards.includes(document.activeElement);
          });
        });
        card.addEventListener("click", () => {
          if (performance.now() < suppressClickUntil) return;
          openDetails(card);
        });
      });

      experienceStage.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" || activePointerId !== null) return;
        isHoverPaused = Boolean(findCardAtPoint(event.clientX, event.clientY));
      });
      experienceStage.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "mouse") isHoverPaused = false;
      });
      experienceStage.addEventListener("pointerdown", (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        const cardTarget =
          event.target instanceof Element
            ? event.target.closest(".experience-card")
            : null;
        if (!cardTarget && !findCardAtPoint(event.clientX, event.clientY)) {
          return;
        }

        activePointerId = event.pointerId;
        dragStartX = event.clientX;
        dragStartRotation = ringRotation;
        dragMoved = false;
        isDragging = true;
        experienceStage.classList.add("is-dragging");
      });

      window.addEventListener("pointermove", (event) => {
        if (event.pointerId !== activePointerId) return;

        const distance = event.clientX - dragStartX;
        if (Math.abs(distance) > 5) dragMoved = true;
        if (!dragMoved) return;

        ringRotation = dragStartRotation + distance * 0.45;
        renderRing();
      });

      const finishDrag = (event) => {
        if (event.pointerId !== activePointerId) return;

        if (dragMoved) {
          suppressClickUntil = performance.now() + 350;
          resumeAfter = performance.now() + 1100;
        }
        activePointerId = null;
        isDragging = false;
        experienceStage.classList.remove("is-dragging");
      };

      window.addEventListener("pointerup", finishDrag);
      window.addEventListener("pointercancel", finishDrag);
      experienceStage.addEventListener("click", (event) => {
        const cardTarget =
          event.target instanceof Element
            ? event.target.closest(".experience-card")
            : null;
        if (cardTarget || performance.now() < suppressClickUntil) return;

        const card = findCardAtPoint(event.clientX, event.clientY);
        if (card) openDetails(card);
      });

      experienceStage.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        const currentCard = event.target.closest(".experience-card");
        if (!currentCard) return;

        const currentIndex = experienceCards.indexOf(currentCard);
        const direction = event.key === "ArrowRight" ? -1 : 1;
        const nextIndex =
          (currentIndex + direction + experienceCards.length) %
          experienceCards.length;

        event.preventDefault();
        ringRotation = nextIndex * 90;
        renderRing();
        experienceCards[nextIndex].focus();
      });

      spinToggle.addEventListener("click", () => {
        isManuallyPaused = !isManuallyPaused;
        spinToggle.setAttribute("aria-pressed", String(isManuallyPaused));
        spinToggle.textContent = isManuallyPaused ? "Resume spin" : "Pause spin";
      });

      if (prefersReducedMotion) {
        spinToggle.disabled = true;
        spinToggle.textContent = "Motion reduced";
        spinToggle.setAttribute("aria-label", "Carousel motion is disabled");
        spinToggle.setAttribute("aria-pressed", "true");
      }

      experienceClose.addEventListener("click", closeDetails);
      experienceOverlay.addEventListener("click", (event) => {
        if (event.target === experienceOverlay) closeDetails();
      });
      document.addEventListener("keydown", (event) => {
        if (!isDetailOpen) return;
        if (event.key === "Escape") {
          event.preventDefault();
          closeDetails();
        } else if (event.key === "Tab") {
          event.preventDefault();
          experienceClose.focus();
        }
      });

      if ("IntersectionObserver" in window) {
        const experienceObserver = new IntersectionObserver(
          ([entry]) => {
            isSectionVisible = entry.isIntersecting;
            if (isSectionVisible) {
              experienceSection.classList.add("is-visible");
            }
          },
          { threshold: 0.12 },
        );
        experienceObserver.observe(experienceSection);
      } else {
        isSectionVisible = true;
        experienceSection.classList.add("is-visible");
      }

      window.requestAnimationFrame(animateRing);

      const beyondSection = document.querySelector("#beyond");
      const beyondVideo = beyondSection?.querySelector("video");
      const beyondAudioToggle = beyondSection?.querySelector(".beyond-sport-audio");

      if (beyondSection) {
        const beyondGrid = beyondSection.querySelector(".beyond-grid");
        const beyondPlaybackStatus = beyondSection.querySelector(
          ".beyond-sport-status",
        );
        const beyondAudioLabel = beyondAudioToggle?.querySelector(
          ".beyond-sport-audio-label",
        );
        const updateBeyondAudioToggle = () => {
          if (!beyondVideo || !beyondAudioToggle) return;
          const soundOn = !beyondVideo.muted;
          beyondAudioToggle.setAttribute("aria-pressed", String(soundOn));
          beyondAudioToggle.setAttribute(
            "aria-label",
            soundOn ? "Turn video sound off" : "Turn video sound on",
          );
          if (beyondAudioLabel) {
            beyondAudioLabel.textContent = soundOn ? "Sound on" : "Sound off";
          }
        };
        const playBeyondVideo = () => {
          if (!beyondVideo) return;
          const playback = beyondVideo.play();
          if (playback) {
            playback
              .then(() => {
                if (beyondPlaybackStatus) beyondPlaybackStatus.textContent = "";
              })
              .catch(() => {
                if (beyondPlaybackStatus) {
                  beyondPlaybackStatus.textContent =
                    "Playback was blocked. Tap the sound control to retry.";
                }
              });
          }
        };

        beyondAudioToggle?.addEventListener("click", () => {
          if (!beyondVideo) return;
          beyondVideo.muted = !beyondVideo.muted;
          updateBeyondAudioToggle();
          if (beyondPlaybackStatus) beyondPlaybackStatus.textContent = "";
          if (beyondVideo.paused) playBeyondVideo();
        });

        beyondVideo?.addEventListener("error", () => {
          if (beyondPlaybackStatus) {
            beyondPlaybackStatus.textContent = "Unable to load the video.";
          }
        });
        beyondVideo?.addEventListener("playing", () => {
          if (beyondPlaybackStatus) beyondPlaybackStatus.textContent = "";
        });
        beyondVideo?.addEventListener("volumechange", updateBeyondAudioToggle);

        const applyBeyondResponsiveLayout = () => {
          if (!beyondGrid) return;
          const responsive =
            window.innerWidth <= 760 ||
            window.innerHeight >= window.innerWidth ||
            window.innerHeight <= 600;
          if (responsive) {
            beyondGrid.style.setProperty(
              "grid-template-columns",
              "repeat(2, minmax(0, 1fr))",
              "important",
            );
            beyondGrid.style.setProperty("grid-template-rows", "auto", "important");
          } else {
            beyondGrid.style.removeProperty("grid-template-columns");
            beyondGrid.style.removeProperty("grid-template-rows");
          }
        };

        applyBeyondResponsiveLayout();
        window.addEventListener("resize", applyBeyondResponsiveLayout);

        const revealBeyond = ([entry]) => {
          if (entry.isIntersecting) {
            beyondSection.classList.add("is-visible");
          }
        };

        if ("IntersectionObserver" in window) {
          new IntersectionObserver(revealBeyond, { threshold: 0.22 }).observe(
            beyondSection,
          );
          if (beyondVideo) {
            new IntersectionObserver(
              ([entry]) => {
                if (entry.isIntersecting) {
                  playBeyondVideo();
                } else {
                  beyondVideo.pause();
                }
              },
              { rootMargin: "200px 0px", threshold: 0.01 },
            ).observe(beyondVideo);
          }
        } else {
          beyondSection.classList.add("is-visible");
          playBeyondVideo();
        }
      }

