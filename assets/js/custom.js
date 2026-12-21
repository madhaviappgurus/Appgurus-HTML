$(document).ready(function () {

    // Client logo slider -  4 Dec 2026
    // <1199 continue running continuously even after clicking or dragging.
    $(function () {
        if (!document.querySelector('.ts-info-wrapper')) return;

        var $wrapper = $('.ts-info-wrapper');
        var $logoMain = $wrapper.find('.clients-logo-main');
        var $logoInner = $wrapper.find('.clients-logo-inner');
        var $PanelSliderMain = $wrapper.find('.ts-info-slider');
        if (!$logoInner.length) return;

        var PX_PER_SEC = 80; // Constant speed (px per second)
        var isDraggingLogo = false;
        var rafId = null;
        var lastTime = null;
        var trackX = null;

        // Desktop (>=1200) = hover panel + hover pause. <=1199 = hamesha chalu
        var desktopQuery = window.matchMedia('(min-width: 1200px)');
        var lastTouchTime = 0;
        var hideTimer;

        function isDesktop() { return desktopQuery.matches; }
        function recentTouch() { return Date.now() - lastTouchTime < 800; } // touch pachi aavta fake mouse events ignore karva

        var drag = {
            active: false,
            touchPending: false,
            moved: false,
            startX: 0,
            startY: 0,
            startTx: 0,
            currentTx: 0
        };

        $logoInner.slick({
            dots: false,
            arrows: false,
            autoplay: false,
            variableWidth: true,
            speed: 300,
            cssEase: 'linear',
            infinite: true,
            draggable: false,
            swipe: false,
            pauseOnHover: false,
            accessibility: false,
            responsive: [
                { breakpoint: 1024, settings: { slidesToShow: 4, infinite: true, dots: false } },
                { breakpoint: 991, settings: { slidesToShow: 3 } },
                { breakpoint: 480, settings: { slidesToShow: 2 } }
            ]
        });

        function getTrack() {
            if (!$logoInner.hasClass('slick-initialized')) return null;
            var slick = $logoInner.slick('getSlick');
            return slick.$slideTrack ? slick.$slideTrack[0] : null;
        }

        function getX(el) {
            if (!el) return 0;
            var tf = getComputedStyle(el).transform;
            if (!tf || tf === 'none') return 0;
            return typeof DOMMatrix !== 'undefined' ? new DOMMatrix(tf).m41 : (parseFloat(tf.split(',')[4]) || 0);
        }

        function setX(el, x) {
            var slick = $logoInner.slick('getSlick');
            var minLoop = slick.getLeft(slick.slideCount);
            var maxLoop = slick.getLeft(0);
            var loopWidth = maxLoop - minLoop;
            if (loopWidth > 0) {
                while (x > maxLoop) x -= loopWidth;
                while (x < minLoop) x += loopWidth;
            }
            trackX = x;
            el.style.transition = 'none';
            el.style.transform = 'translate3d(' + x + 'px, 0px, 0px)';
        }

        function pauseSlider() {
            cancelAnimationFrame(rafId);
            rafId = null;
            lastTime = null;
            var el = getTrack();
            if (el) setX(el, trackX !== null ? trackX : getX(el));
        }

        function playSlider() {
            if (drag.active) return;
            var el = getTrack();
            if (!el) return;
            if (trackX === null) trackX = getX(el);
            cancelAnimationFrame(rafId);
            lastTime = null;

            function step(now) {
                if (drag.active) return;
                var currentEl = getTrack();
                if (!currentEl) return;
                if (lastTime === null) lastTime = now;
                var dt = Math.min((now - lastTime) / 1000, 0.1);
                lastTime = now;
                setX(currentEl, trackX - PX_PER_SEC * dt);
                rafId = requestAnimationFrame(step);
            }
            rafId = requestAnimationFrame(step);
        }

        function startDrag(x, y) {
            pauseSlider();
            drag.active = true;
            drag.moved = false;
            drag.startX = x;
            drag.startY = y;
            drag.startTx = trackX || 0;
            drag.currentTx = drag.startTx;
            isDraggingLogo = false;
            $logoMain.addClass('is-grabbing');
        }

        function moveDrag(x) {
            var dx = x - drag.startX;
            if (Math.abs(dx) > 4) {
                drag.moved = true;
                isDraggingLogo = true;
                closeAll();
            }
            var el = getTrack();
            if (!el) return;
            drag.currentTx = drag.startTx + dx;
            setX(el, drag.currentTx);
        }

        function stopDrag() {
            drag.touchPending = false;
            if (!drag.active) return;
            drag.active = false;
            $logoMain.removeClass('is-grabbing');
            trackX = drag.currentTx;

            // <=1199: hamesha chalu. Desktop: hover/panel na hoy toj chalu
            if (!isDesktop() || (!$logoInner.is(':hover') && !$PanelSliderMain.hasClass('is-view'))) {
                playSlider();
            }
            setTimeout(function () {
                drag.moved = false;
                isDraggingLogo = false;
            }, 250);
        }

        // Hover & drag events (scoped to $logoInner / $wrapper)
        $logoInner
            .on('mouseenter.ts', function () {
                if (!isDesktop() || recentTouch()) return; // <=1199 par pause nahi
                if (!drag.active) pauseSlider();
            })
            .on('mouseleave.ts', function () {
                if (!isDesktop()) return;
                if (!drag.active && !$PanelSliderMain.hasClass('is-view')) playSlider();
            })
            .on('mousedown.ts', function (e) {
                if (e.button !== 0 || !getTrack()) return;
                if (recentTouch()) return; // touch ni fake mouse event ignore
                e.preventDefault();
                startDrag(e.clientX, e.clientY);
            })
            .on('touchstart.ts', function (e) {
                lastTouchTime = Date.now();
                var t = e.originalEvent && e.originalEvent.touches;
                if (!t || t.length !== 1 || !getTrack()) return;
                drag.touchPending = true;
                drag.moved = false;
                drag.startX = t[0].clientX;
                drag.startY = t[0].clientY;
            })
            .on('touchmove.ts', function (e) {
                lastTouchTime = Date.now();
                var t = e.originalEvent && e.originalEvent.touches;
                if (!t || t.length !== 1) return;
                var cx = t[0].clientX;
                var cy = t[0].clientY;
                if (drag.touchPending && !drag.active) {
                    if (Math.abs(cy - drag.startY) > Math.abs(cx - drag.startX) && Math.abs(cy - drag.startY) > 5) {
                        drag.touchPending = false;
                        return;
                    }
                    if (Math.abs(cx - drag.startX) > 5) {
                        drag.touchPending = false;
                        startDrag(drag.startX, drag.startY);
                    }
                }
                if (drag.active) {
                    e.preventDefault();
                    moveDrag(cx);
                }
            })
            .on('touchend.ts touchcancel.ts', function () {
                lastTouchTime = Date.now();
                stopDrag();
                // simple tap par pan slider chalu rakho
                if (!isDesktop() && !drag.active && !rafId) playSlider();
            });

        $(window)
            .off('mousemove.ts mouseup.ts blur.ts')
            .on('mousemove.ts', function (e) { if (drag.active) moveDrag(e.clientX); })
            .on('mouseup.ts blur.ts', stopDrag);

        $wrapper.on('click.ts', '.client-logo-wrap', function (e) {
            if (drag.moved || isDraggingLogo) {
                e.preventDefault();
                drag.moved = false;
                return;
            }
            if (window.innerWidth <= 1199 && $(this).data('link')) {
                window.open($(this).data('link'), '_blank');
            }
        });

        // Desktop hover panel
        function closeAll() {
            $wrapper.find('.ts-info-panel.is-active').removeClass('is-active');
            $PanelSliderMain.removeClass('is-view');
            if (!drag.active && (!isDesktop() || !$logoInner.is(':hover'))) playSlider();
        }

        function openPanel(id) {
            if (drag.active) return;
            clearTimeout(hideTimer);
            var $target = $wrapper.find('.ts-info-panel[data-panel-id="' + id + '"]');
            if (!$target.length) return;
            $wrapper.find('.ts-info-panel.is-active').not($target).removeClass('is-active');
            $target.addClass('is-active');
            $PanelSliderMain.addClass('is-view');
            pauseSlider();
        }

        function scheduleClose() {
            clearTimeout(hideTimer);
            hideTimer = setTimeout(closeAll, 150);
        }

        $wrapper
            .on('mouseenter.ts', '.client-logo-wrap', function () {
                if (!isDesktop()) return;
                var id = $(this).attr('data-panel');
                if (typeof id === 'undefined') scheduleClose();
                else openPanel(id);
            })
            .on('mouseleave.ts', '.client-logo-wrap', function () { if (isDesktop()) scheduleClose(); })
            .on('mouseenter.ts', '.ts-info-panel', function () { clearTimeout(hideTimer); })
            .on('mouseleave.ts', '.ts-info-panel', function () { if (isDesktop()) scheduleClose(); });

        if (desktopQuery.addEventListener) {
            desktopQuery.addEventListener('change', function () {
                if (!desktopQuery.matches) {
                    closeAll();
                    playSlider();
                }
            });
        }

        playSlider();
    });
    // end

    $('.team-title-slider').slick({
        dots: false,
        arrows: false,
        autoplay: true,
        variableWidth: true,
        autoplaySpeed: 0,
        // slidesToShow: 5,
        speed: 8000,
        cssEase: "linear",
        pauseOnHover: false,
    });

    $('.team-person-slider').slick({
        dots: false,
        arrows: true,
        autoplay: false,
        autoplaySpeed: 2000,
        infinite: true,
        slidesToShow: 5,
        slidesToScroll: 1,
        touchThreshold: 500,
        // speed: 2000,

        responsive: [{
            breakpoint: 1400,
            settings: {
                autoplay: true,
                autoplaySpeed: 2000,
                slidesToShow: 5,
                infinite: true,
                dots: false
            }
        }, {
            breakpoint: 1200,
            settings: {
                slidesToShow: 4,
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 3,
            }
        }, {
            breakpoint: 480,
            settings: {
                slidesToShow: 2,
            }
        }]
    });



    $('.industries-slider-main').slick({
        dots: false,
        arrows: false,
        autoplay: false,
        infinite: false,
        slidesToShow: 3,
        slidesToScroll: 1,
        touchThreshold: 500,
        // speed: 2000,

        responsive: [{
            breakpoint: 1400,
            settings: {
                slidesToShow: 2,
                infinite: false,
                dots: false
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 2,
            }
        }, {
            breakpoint: 550,
            settings: {
                slidesToShow: 1,
            }
        }]
    });


    $('.case-studies-slider').slick({
        dots: false,
        arrows: false,
        autoplay: false,
        infinite: false,
        slidesToShow: 3,
        slidesToScroll: 1,
        // speed: 2000,

        responsive: [{
            breakpoint: 1400,
            settings: {
                slidesToShow: 3,
                infinite: false,
                dots: false
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 2,
            }
        }, {
            breakpoint: 550,
            settings: {
                slidesToShow: 1,
            }
        }]
    });



    $('.blogs-sec-slider').slick({
        dots: false,
        arrows: false,
        autoplay: false,
        infinite: false,
        slidesToShow: 3,
        slidesToScroll: 1,
        // speed: 2000,

        responsive: [{
            breakpoint: 1024,
            settings: {
                slidesToShow: 3,
                infinite: true,
                dots: false
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 2,
            }
        }, {
            breakpoint: 480,
            settings: {
                slidesToShow: 1,
            }
        }]
    });


    $('.testimonials--slider').slick({
        dots: true,
        arrows: false,
        autoplay: false,
        infinite: false,
        slidesToShow: 1,
        slidesToScroll: 1,
        asNavFor: '.testimonials--slider .slick-dots'
        // speed: 2000,
    });

    $('.testimonials--slider .slick-dots').slick({
        dots: false,
        arrows: false,
        autoplay: false,
        infinite: false,
        // slidesToShow: 10,
        // slidesToScroll: 1,
        centerMode: true,
        variableWidth: true,
        asNavFor: '.testimonials--slider',
        autoplaySpeed: 0,
        // pauseOnHover: false,
    });




    const $slider = $('.ai-dev-services-slider');
    const $track = $('.custom-scrollbar-track');
    const $thumb = $('.custom-scrollbar-thumb');

    let totalSlides = 0;
    let visibleSlides = 4;

    $slider.on('init', function (event, slick) {
        totalSlides = slick.slideCount;
        visibleSlides = slick.options.slidesToShow;
        updateThumbWidth(slick);
        updateThumbPosition(slick.currentSlide);
    });

    $slider.slick({
        dots: false,
        arrows: false,
        infinite: false,
        autoplay: false,
        slidesToShow: 4,
        slidesToScroll: 1,
        touchThreshold: 100,
        responsive: [{
            breakpoint: 1199,
            settings: {
                slidesToShow: 3
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 2
            }
        }, {
            breakpoint: 767,
            settings: {
                slidesToShow: 1
            }
        },]
    });

    $slider.on('afterChange', function (event, slick, currentSlide) {
        updateThumbWidth(slick);
        updateThumbPosition(currentSlide);
    });

    function updateThumbWidth(slick) {
        const trackWidth = $track.width();
        const thumbWidth = (slick.options.slidesToShow / slick.slideCount) * trackWidth;
        $thumb.css('width', thumbWidth + 'px');
    }

    function updateThumbPosition(currentSlide) {
        const trackWidth = $track.width();
        const thumbWidth = $thumb.width();
        const maxScrollable = totalSlides - visibleSlides;
        const maxLeft = trackWidth - thumbWidth;
        const percent = currentSlide / maxScrollable;

        $thumb.css('left', percent * maxLeft + 'px');
    }

    $track.on('click', function (e) {
        const trackOffset = $(this).offset().left;
        const clickX = e.pageX - trackOffset;
        const trackWidth = $(this).width();
        const clickPercent = clickX / trackWidth;
        const maxSlide = totalSlides - visibleSlides;
        const goToSlide = Math.round(clickPercent * maxSlide);

        $slider.slick('slickGoTo', goToSlide);
    });

    // Update on resize
    $(window).on('resize', function () {
        const slick = $slider.slick('getSlick');
        updateThumbWidth(slick);
        updateThumbPosition(slick.currentSlide);
    });



    $('.iot-industry-served-slider').slick({
        dots: false,
        arrows: false,
        infinite: false,
        autoplay: false,
        slidesToShow: 4,
        slidesToScroll: 1,
        touchThreshold: 100,
        responsive: [{
            breakpoint: 1599,
            settings: {
                slidesToShow: 3
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 2
            }
        }, {
            breakpoint: 580,
            settings: {
                slidesToShow: 1
            }
        },]
    });

    $('.ai-client-review-slider').slick({
        dots: false,
        arrows: false,
        autoplay: false,
        autoplaySpeed: 2000,
        infinite: false,
        slidesToShow: 3,
        touchThreshold: 100,
        slidesToScroll: 1,
        // speed: 2000,

        responsive: [{
            breakpoint: 1400,
            settings: {
                slidesToShow: 3,
            }
        }, {
            breakpoint: 1200,
            settings: {
                slidesToShow: 2,
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 2,
            }
        }, {
            breakpoint: 480,
            settings: {
                slidesToShow: 1,
            }
        }]
    });


    $('.wca-bussiness-slider').slick({
        dots: false,
        arrows: false,
        autoplay: false,
        autoplaySpeed: 2000,
        infinite: false,
        slidesToShow: 5,
        touchThreshold: 100,
        slidesToScroll: 1,
        // speed: 2000,

        responsive: [{
            breakpoint: 1400,
            settings: {
                slidesToShow: 3,
            }
        }, {
            breakpoint: 1200,
            settings: {
                slidesToShow: 3,
            }
        }, {
            breakpoint: 991,
            settings: {
                slidesToShow: 2,
            }
        }, {
            breakpoint: 480,
            settings: {
                slidesToShow: 1,
            }
        }]
    });


    $('.iws_row_slider').slick({
        speed: 5000,
        arrows: false,
        autoplay: true,
        autoplaySpeed: 0,
        cssEase: 'linear',
        swipe: false,
        slidesToShow: 1,
        slidesToScroll: 1,
        pauseOnFocus: false,
        pauseOnHover: false,
        variableWidth: true
    });

    $('.iws_row_slider2').slick({
        speed: 5000,
        arrows: false,
        autoplay: true,
        autoplaySpeed: 0,
        cssEase: 'linear',
        slidesToShow: 1,
        swipe: false,
        slidesToScroll: 1,
        rtl: true,
        pauseOnFocus: false,
        pauseOnHover: false,
        variableWidth: true
    });

    // $(".iws_row_slider").slick({
    //     autoplay: true,
    //     autoplaySpeed: 0,
    //     speed: 5000,
    //     arrows: false,
    //     swipe: false,
    //     slidesToShow: 4,
    //     cssEase: "linear",
    //     pauseOnFocus: false,
    //     pauseOnHover: false,
    //     rtl: true
    // });






    // var typed = new Typed("#typed", {
    //     stringsElement: '#typed-strings',
    //     typeSpeed: 40,
    //     loop: true,
    //     backDelay: 3000,
    //     backSpeed: 5,
    // });




    // scroll hide and show

    $('.navbar-nav li a').on('click', function () {
        $('.navbar-collapse').collapse('hide');
    });

    $(".navbar-toggler").click(function () {
        $("body").toggleClass("no-scroll");
    });

    $(".header-menu a").click(function () {
        $("body").removeClass("no-scroll");
    });

    $('.header-btn-main a').on('click', function () {
        $('.navbar-collapse').collapse('hide');
    });


    // top nav header scroll active class add start

    // $(window).scroll(function() {
    //     var scroll = $(window).scrollTop();
    //     if (scroll > 0) {
    //         $(".header-main").addClass("active");
    //     } else {
    //         $(".header-main").removeClass("active");
    //     }
    // });


    $(function () {

        var scroll = $(document).scrollTop();
        var navHeight = $('.header-main').outerHeight();

        $(window).scroll(function () {

            var scrolled = $(document).scrollTop();

            if (scrolled > navHeight) {

                $('.header-main').addClass('active');
            } else {
                $('.header-main').removeClass('active');
            }

            if (scrolled > scroll) {
                $('.header-main').removeClass('sticky');
            } else {
                $('.header-main').addClass('sticky');
            }

            scroll = $(document).scrollTop();

        });

    });



    // top nav header scroll active class add end


    // setInterval(function () {
    //   var $snowflake = $("<div></div>").addClass("snowflake");
    //   $snowflake.css({
    //     left: Math.random() * $(window).width() + "px",
    //     width: (Math.random() * 10) + "px",
    //     height: (Math.random() * 10) + "px", // Ensures height matches width
    //     animationDuration: (Math.random() * 3 + 2) + "s",
    //     opacity: Math.random()
    //   });
    //   $(".banner-sec").append($snowflake);

    //   setTimeout(function () {
    //     $snowflake.remove();
    //   }, 3000);
    // }, 100);


});




// var $portfolioItem = $('.grid').isotope({
//     itemSelector: '.grid-item',
//     layoutMode: 'fitRows'
// });

// $portfolioItem.imagesLoaded(function() {
//     $portfolioItem.isotope('layout');
// });

// $('.filter-button-group button').click(function() {
//     $('.filter-button-group button').removeClass('is-checked');
//     $(this).addClass('is-checked');

//     var selector = $(this).attr('data-filter');
//     $portfolioItem.isotope({
//         filter: selector
//     });
//     return false;
// });


$(window).on('load', function () {
    setTimeout(function () {
        $('.portfolio-loader-main').fadeOut('slow');
    });
});


$('.ai-p-step-info-click').each(function () {
    var $parent = $(this).closest('.ai-p-step-info-main');

    // Hover behavior
    $(this).hover(
        function () {
            $parent.addClass('open-tooltip');
        },
        function () {
            $parent.removeClass('open-tooltip');
        }
    );

    // Click behavior
    // $(this).on('click', function(e) {
    //     e.preventDefault();
    //     $parent.toggleClass('open-tooltip');
    // });
});

$('.sdropdown-slider').slick({
    dots: false,
    arrows: false,
    autoplay: false,
    infinite: true,
    autoplaySpeed: 2000,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1
});

$('#menu_servece1,#menu_industries1').click(function () {
    $('.sdropdown-slider').slick('slickPlay');
});

$('#menu_servece1,#menu_industries1').hover(function () {
    $('.sdropdown-slider').slick('slickPlay');
});


// Service Menu Tabs on Header - Hover + Click
if ($('#service-Tabs').length) {
    const $serviceTabs = $('#service-Tabs .nav-link');
    const $tabContent = $('#serviceTabsContent .tab-pane');
    $serviceTabs.on('mouseenter', function () {

        const $this = $(this);
        const target = $this.attr('data-bs-target');

        if (!target) return;

        // Remove active state from all tabs and contents
        $serviceTabs.removeClass('active');
        $tabContent.removeClass('show active');

        // Add active state only to hovered tab
        $this.addClass('active');

        // Show only its corresponding content
        $(target).addClass('show active');
    });

}

// Header Service Menu & Company Menu Backdrop Overlay
(function () {
    if (window.innerWidth > 992) {

        var overlayTimeout = null;

        function activateOverlay() {
            clearTimeout(overlayTimeout);
            $('body').addClass('menu-overlay-active');
        }

        function deactivateOverlay() {
            clearTimeout(overlayTimeout);
            overlayTimeout = setTimeout(function () {
                var isHovered = $('.header-main .navbar-nav > li.service-mega-menu:hover, .header-main .navbar-nav > li.company-main:hover, .header-main .navbar-nav > li.industries_menu:hover').length > 0;
                var isCollapseOpen = $('#servmenu_collapse1.show, #company_collapse1.show, #industries_collapse1.show').length > 0;
                if (!isHovered && !isCollapseOpen) {
                    $('body').removeClass('menu-overlay-active');
                }
            }, 60);
        }

        // Desktop hover events for Service Menu & Company Menu
        $('.header-main .navbar-nav > li.service-mega-menu, .header-main .navbar-nav > li.company-main, .header-main .navbar-nav > li.industries_menu').on('mouseenter', function () {
            if (window.innerWidth >= 992) {
                activateOverlay();
            }
        }).on('mouseleave', function () {
            if (window.innerWidth >= 992) {
                deactivateOverlay();
            }
        });

        // Bootstrap collapse events (clicks on desktop or mobile)
        $('#servmenu_collapse1, #company_collapse1, #industries_collapse1').on('show.bs.collapse shown.bs.collapse', function () {
            activateOverlay();
        }).on('hidden.bs.collapse', function () {
            deactivateOverlay();
        });

        // Dismiss open menus and overlay on clicking outside header when overlay is active
        $(document).on('click', function (e) {
            if ($('body').hasClass('menu-overlay-active') && !$(e.target).closest('.site-header').length) {
                $('#servmenu_collapse1, #company_collapse1, #industries_collapse1').collapse('hide');
                $('body').removeClass('menu-overlay-active');
            }
        });

        // Also close overlay when main navbar collapses (on mobile)
        $('#navbarNavDropdown').on('hidden.bs.collapse', function () {
            deactivateOverlay();
        });

        // Auto-dismiss overlay when user scrolls past the header height threshold
        $(window).on('scroll.menuOverlay', function () {
            if ($('body').hasClass('menu-overlay-active')) {
                var scrolled = $(document).scrollTop();
                var threshold = $('.header-main').outerHeight() || 80;
                if (scrolled > threshold) {
                    $('#servmenu_collapse1, #company_collapse1, #industries_collapse1').collapse('hide');
                    $('body').removeClass('menu-overlay-active');
                }
            }
        });
    }
})();




// AI Tool JS Start
(function () {
    "use strict";

    const widget = document.getElementById("aiWidget");
    const toggle = document.getElementById("aiToggle");
    const panel = document.getElementById("aiPanel");
    const closeButton = document.getElementById("aiClose");

    // Check required widget elements
    if (!widget || !toggle || !panel || !closeButton) {
        console.error("AI widget error: Required HTML elements are missing.");
        return;
    }

    // Create toast automatically if it is missing from the HTML
    let toast = document.getElementById("aiToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "aiToast";
        toast.className = "ai-toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
    }

    const promptText =
        "I am evaluating App Gurus. What are the key takeaways from their website? https://appgurus.com.au";

    // Provider URLs
    const providers = {
        chatgpt: function () {
            const url = new URL("https://chatgpt.com/");
            url.searchParams.set("prompt", promptText);
            return url.toString();
        },

        gemini: function () {
            return (
                "https://www.google.com/search?udm=50&aep=11&q=" +
                encodeURIComponent(promptText)
            );
        }
    };

    let toastTimer = null;

    // Open widget
    function openWidget() {
        widget.classList.add("is-open");
        toggle.setAttribute("aria-expanded", "true");
        panel.setAttribute("aria-hidden", "false");
    }

    // Close widget
    function closeWidget() {
        widget.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        panel.setAttribute("aria-hidden", "true");
    }

    // Display toast message
    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("show");

        if (toastTimer) {
            clearTimeout(toastTimer);
        }

        toastTimer = setTimeout(function () {
            toast.classList.remove("show");
        }, 4000);
    }

    // Copy prompt to clipboard
    async function copyPrompt() {
        // Modern Clipboard API
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(promptText);
                return true;
            }
        } catch (error) {
            console.warn("Clipboard API failed:", error);
        }

        // Fallback for older browsers
        let textarea;

        try {
            textarea = document.createElement("textarea");
            textarea.value = promptText;
            textarea.setAttribute("readonly", "");

            Object.assign(textarea.style, {
                position: "fixed",
                left: "-9999px",
                top: "0",
                opacity: "0"
            });

            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            textarea.setSelectionRange(0, textarea.value.length);

            return document.execCommand("copy");
        } catch (error) {
            console.warn("Clipboard fallback failed:", error);
            return false;
        } finally {
            if (textarea && textarea.parentNode) {
                textarea.parentNode.removeChild(textarea);
            }
        }
    }

    // Open provider in a new tab
    function openProvider(url) {
        const newTab = window.open(url, "_blank");

        if (newTab) {
            try {
                newTab.opener = null;
            } catch (error) {
                console.warn("Could not clear tab opener:", error);
            }
        }

        return newTab;
    }

    // Main toggle button
    toggle.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();

        if (widget.classList.contains("is-open")) {
            closeWidget();
        } else {
            openWidget();
        }
    });

    // Close button
    closeButton.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        closeWidget();
    });

    // Prevent clicks inside the panel from closing it
    panel.addEventListener("click", function (event) {
        event.stopPropagation();
    });

    // Close when clicking outside the widget
    document.addEventListener("click", function (event) {
        if (!widget.contains(event.target)) {
            closeWidget();
        }
    });

    // Close with Escape key
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeWidget();
        }
    });

    // ChatGPT and Gemini buttons
    widget.querySelectorAll(".ai-provider").forEach(function (button) {
        button.addEventListener("click", async function (event) {
            event.preventDefault();
            event.stopPropagation();

            const provider = button.dataset.provider;

            if (provider === "chatgpt") {
                // Open ChatGPT using your working prompt parameter
                const newTab = openProvider(providers.chatgpt());

                closeWidget();

                if (!newTab) {
                    showToast(
                        "Pop-up blocked. Allow pop-ups and try again."
                    );
                    return;
                }

                // Copy prompt as a fallback
                const copied = await copyPrompt();

                showToast(
                    copied ?
                        "ChatGPT opened. If the prompt is missing, paste it using Cmd+V or Ctrl+V." :
                        "ChatGPT opened. If the prompt is missing, copy and paste it manually."
                );

                return;
            }

            if (provider === "gemini") {
                const newTab = openProvider(providers.gemini());

                closeWidget();

                showToast(
                    newTab ?
                        "Google AI Mode opened with your prompt." :
                        "Pop-up blocked. Allow pop-ups and try again."
                );
            }
        });
    });

})();
// AI Tool JS End

// sticky hero banner
$(function () {
    var $banner = $('.sticky_banner .banner-wrap');
    var bannerEl = $banner.get(0);
    if (!bannerEl) return;

    var mq = window.matchMedia('(min-width: 300px)');

    var ticking = false;
    var bannerHeight = $banner.outerHeight();

    function reset() {
        bannerEl.style.transform = '';
        bannerEl.style.opacity = '';
    }

    function scaleBanner() {
        ticking = false;

        if (!mq.matches) {
            reset();
            return;
        }

        // Safari bounce (negative scroll) handle
        var scroll = Math.max(window.pageYOffset || document.documentElement.scrollTop || 0, 0);
        var progress = Math.min(Math.max(scroll / bannerHeight, 0), 1);

        var scale = 1 - (progress * 0.1);
        var opacity = 1 - (progress * 0.5);

        bannerEl.style.transform = 'scale(' + scale.toFixed(4) + ') translateZ(0)';
        bannerEl.style.opacity = opacity.toFixed(3);
    }

    function onScroll() {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(scaleBanner);
        }
    }

    function onResize() {
        bannerHeight = $banner.outerHeight();
        onScroll();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.addEventListener('load', onResize);

    scaleBanner();
});


// Scale Section Effect JS
$(function () {

  function getOffset() {
    // <575px = 100, desktop/tablet = 200
    return window.matchMedia('(max-width: 575px)').matches ? 250 : 200;
  }

  function checkSections() {
    var offset = getOffset();
    var triggerPoint = $(window).scrollTop() + $(window).height() - offset;

    $('.scale-section').each(function () {
      var $sec = $(this);
      if ($sec.offset().top < triggerPoint) {
        $sec.addClass('in-view');
      } else {
        $sec.removeClass('in-view');
      }
    });
  }

  $(window).on('scroll resize', checkSections);
  checkSections();
});


// Banner video slider - 10/12/26
$('.banner-video-slider').slick({
    dots: true,
    focusOnSelect: true,
    slidesToShow: 1,
    slidesToScroll: 1,
    speed: 2000,
    autoplay: true,
    autoplaySpeed: 3000,
    arrows: false,
    fade: true,
    responsive: [{
        breakpoint: 992,
        settings: {
            dots: false,
        }
    }]
});

// Read more js for testimonial 
$(function () {
    var maxHeight = 240, timer;

    function update() {
        $(".testimonial-text").each(function () {
            var $t = $(this), $b = $t.siblings(".read-more-btn").first();
            if (!$b.length || !this.scrollHeight) return;
            var over = this.scrollHeight > maxHeight;
            $b.toggleClass("show-readmore", over);
            if (!over) $t.removeClass("show-full");
        });
    }

    function debounced() {
        clearTimeout(timer);
        timer = setTimeout(update, 50);
    }

    update();
    $(window).on("load resize", debounced);

    $(document).on("click", ".read-more-btn", function () {
        var $t = $(this).siblings(".testimonial-text").first();
        var open = $t.toggleClass("show-full").hasClass("show-full");
        $(this).text(open ? "Read Less" : "Read More");
    });

    new MutationObserver(debounced).observe(document.body, {
        childList: true, characterData: true, subtree: true
    });
});

// Awards logo slider - 17/12/26 
var $logoSlider = $('.tc-logos-row');
$logoSlider.slick({
    // slidesToShow: 5,
    // // slidesToScroll: 5,
    // variableWidth: true,
    // swipeToSlide: true,
    // autoplay: true,
    // cssEase: 'linear',
    // infinite: true,
    // autoplaySpeed: 0,
    // touchThreshold: 10,
    // // touchMove: true,
    // // draggable: true,
    // // swipe: true,
    // speed: 6000,
    // arrows: false,
    // dots: false,
    // pauseOnHover: true,
    // pauseOnFocus: true,

    /* old */
    // slidesToShow: 5,
    variableWidth: true,
    // slidesToScroll: 5,
    swipeToSlide: true,
    autoplay: false,
    autoplaySpeed: 900,
    touchThreshold: 100,
    touchMove: true,
    draggable: true,
    swipe: true,
    speed: 800,
    arrows: false,
    dots: false,
    infinite: true,
    pauseOnHover: true,
    
    responsive: [
      { breakpoint: 1500, settings: { slidesToShow: 4 } },
      { breakpoint: 992,  settings: { slidesToShow: 3 } },
      { breakpoint: 576,  settings: { slidesToShow: 2 } }
    ]
});
// Pause on hover
$logoSlider.on('mouseenter', function () {
    $(this).slick('slickPause');
});

// Resume on mouse leave
$logoSlider.on('mouseleave', function () {
    $(this).slick('slickPlay');
});




