window.requestAnimationFrame =
    window.__requestAnimationFrame ||
    window.requestAnimationFrame ||
    window.webkitRequestAnimationFrame ||
    window.mozRequestAnimationFrame ||
    window.oRequestAnimationFrame ||
    window.msRequestAnimationFrame ||
    (function () {
        return function (callback, element) {
            var lastTime = element.__lastTime;
            if (lastTime === undefined) {
                lastTime = 0;
            }
            var currTime = Date.now();
            var timeToCall = Math.max(1, 33 - (currTime - lastTime));
            window.setTimeout(callback, timeToCall);
            element.__lastTime = currTime + timeToCall;
        };
    })();

window.isDevice = (/android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(((navigator.userAgent || navigator.vendor || window.opera)).toLowerCase()));

/* chon luong */
var loaded = false;
var init = function () {
    if (loaded) return;
    loaded = true;
    if (window.isDevice) {
        initMobile();
    } else {
        initDesktop();
    }
};

/* LUỒNG DESKTOP  */
var initDesktop = function () {
    var canvas = document.getElementById('heart');
    var ctx = canvas.getContext('2d');
    var width = canvas.width = innerWidth;
    var height = canvas.height = innerHeight;
    var rand = Math.random;

    ctx.fillStyle = "rgba(0,0,0,1)";
    ctx.fillRect(0, 0, width, height);

    var isHeartStarted = false;
    var stars = [];
    for (var s = 0; s < 200; s++) {
        stars.push({
            x: rand() * width,
            y: rand() * height,
            size: rand() > 0.5 ? 1 : 3,
            alpha: rand(),
            speed: 0.01 + rand() * 0.02
        });
    }

    function drawUniverse() {
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(0, 0, width, height);
        for (var s = 0; s < stars.length; s++) {
            var star = stars[s];
            star.alpha += star.speed;
            if (star.alpha > 1 || star.alpha < 0.1) {
                star.speed = -star.speed;
            }
            ctx.fillStyle = "rgba(255,255,255," + Math.abs(star.alpha) + ")";
            ctx.fillRect(star.x, star.y, star.size, star.size);
        }
    }

    var heartPosition = function (rad) {
        return [Math.pow(Math.sin(rad), 3), -(15 * Math.cos(rad) - 5 * Math.cos(2 * rad) - 2 * Math.cos(3 * rad) - Math.cos(4 * rad))];
    };
    var scaleAndTranslate = function (pos, sx, sy, dx, dy) {
        return [dx + pos[0] * sx, dy + pos[1] * sy];
    };

    window.addEventListener('resize', function () {
        width = canvas.width = innerWidth;
        height = canvas.height = innerHeight;
        ctx.fillStyle = "rgba(0,0,0,1)";
        ctx.fillRect(0, 0, width, height);
    });

    var pointsOrigin = [];
    var i;
    for (i = 0; i < Math.PI * 2; i += 0.1) pointsOrigin.push(scaleAndTranslate(heartPosition(i), 210, 13, 0, 0));
    for (i = 0; i < Math.PI * 2; i += 0.1) pointsOrigin.push(scaleAndTranslate(heartPosition(i), 150, 9, 0, 0));
    for (i = 0; i < Math.PI * 2; i += 0.1) pointsOrigin.push(scaleAndTranslate(heartPosition(i), 90, 5, 0, 0));
    var heartPointsCount = pointsOrigin.length;

    var targetPoints = [];
    var pulse = function (kx, ky) {
        for (i = 0; i < pointsOrigin.length; i++) {
            targetPoints[i] = [];
            targetPoints[i][0] = kx * pointsOrigin[i][0] + width / 2;
            targetPoints[i][1] = ky * pointsOrigin[i][1] + height / 2;
        }
    };

    var e = [];
    for (i = 0; i < heartPointsCount; i++) {
        var x = rand() * width;
        var y = rand() * height;
        e[i] = {
            vx: 0, vy: 0, R: 2,
            speed: rand() + 5,
            q: ~~(rand() * heartPointsCount),
            D: 2 * (i % 2) - 1,
            force: 0.2 * rand() + 0.7,
            f: "hsla(0," + ~~(40 * rand() + 60) + "%," + ~~(60 * rand() + 20) + "%,.3)",
            trace: []
        };
        for (var k = 0; k < 50; k++) e[i].trace[k] = {x: x, y: y};
    }

    var config = { traceK: 0.4 };

    function getHumanHeartbeatScale(ms) {
        var period = (ms / 1200) % 1.0;
        if (period < 0.12) {
            return 1 + Math.sin((period / 0.12) * Math.PI) * 0.18;
        } else if (period < 0.22) {
            return 1;
        } else if (period < 0.40) {
            return 1 + Math.sin(((period - 0.22) / 0.18) * Math.PI) * 0.32;
        } else {
            return 1;
        }
    }

    var loop = function () {
        var currentTime = Date.now();
        if (!isHeartStarted) {
            drawUniverse();
        } else {
            var pulseScale = getHumanHeartbeatScale(currentTime);
            pulse(pulseScale, pulseScale);
            ctx.fillStyle = "rgba(0,0,0,.1)";
            ctx.fillRect(0, 0, width, height);
            for (i = e.length; i--;) {
                var u = e[i];
                var q = targetPoints[u.q];
                var dx = u.trace[0].x - q[0];
                var dy = u.trace[0].y - q[1];
                var length = Math.sqrt(dx * dx + dy * dy);
                if (10 > length) {
                    if (0.95 < rand()) {
                        u.q = ~~(rand() * heartPointsCount);
                    } else {
                        if (0.99 < rand()) { u.D *= -1; }
                        u.q += u.D;
                        u.q %= heartPointsCount;
                        if (0 > u.q) { u.q += heartPointsCount; }
                    }
                }
                u.vx += -dx / length * u.speed;
                u.vy += -dy / length * u.speed;
                u.trace[0].x += u.vx;
                u.trace[0].y += u.vy;
                u.vx *= u.force;
                u.vy *= u.force;
                for (k = 0; k < u.trace.length - 1;) {
                    var T = u.trace[k];
                    var N = u.trace[++k];
                    N.x -= config.traceK * (N.x - T.x);
                    N.y -= config.traceK * (N.y - T.y);
                }
                ctx.fillStyle = u.f;
                for (k = 0; k < u.trace.length; k++) {
                    ctx.fillRect(u.trace[k].x, u.trace[k].y, 1, 1);
                }
            }
        }
        window.requestAnimationFrame(loop, canvas);
    };

    window.addEventListener('click', function () {
        if (!isHeartStarted) {
            isHeartStarted = true;
            ctx.fillStyle = "rgba(0,0,0,1)";
            ctx.fillRect(0, 0, width, height);
        }
    });

    loop();
};

/* LUỒNG MOBILE */
var initMobile = function () {
    var canvas = document.getElementById('heart');
    var ctx = canvas.getContext('2d');
    var width = canvas.width = innerWidth;
    var height = canvas.height = innerHeight;
    var rand = Math.random;

    ctx.fillStyle = "rgba(0,0,0,1)";
    ctx.fillRect(0, 0, width, height);

    var isHeartStarted = false;
    var stars = [];
    for (var s = 0; s < 80; s++) {
        stars.push({
            x: rand() * width,
            y: rand() * height,
            size: rand() > 0.5 ? 1 : 3,
            alpha: rand(),
            speed: 0.01 + rand() * 0.02
        });
    }

    function drawUniverse() {
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(0, 0, width, height);
        for (var s = 0; s < stars.length; s++) {
            var star = stars[s];
            star.alpha += star.speed;
            if (star.alpha > 1 || star.alpha < 0.1) {
                star.speed = -star.speed;
            }
            ctx.fillStyle = "rgba(255,255,255," + Math.abs(star.alpha) + ")";
            ctx.fillRect(star.x, star.y, star.size, star.size);
        }
    }

    var heartPosition = function (rad) {
        return [Math.pow(Math.sin(rad), 3), -(15 * Math.cos(rad) - 5 * Math.cos(2 * rad) - 2 * Math.cos(3 * rad) - Math.cos(4 * rad))];
    };
    var scaleAndTranslate = function (pos, sx, sy, dx, dy) {
        return [dx + pos[0] * sx, dy + pos[1] * sy];
    };

    window.addEventListener('resize', function () {
        width = canvas.width = innerWidth;
        height = canvas.height = innerHeight;
        ctx.fillStyle = "rgba(0,0,0,1)";
        ctx.fillRect(0, 0, width, height);
    });

    var pointsOrigin = [];
    var i;
    for (i = 0; i < Math.PI * 2; i += 0.3) pointsOrigin.push(scaleAndTranslate(heartPosition(i), 210, 13, 0, 0));
    for (i = 0; i < Math.PI * 2; i += 0.3) pointsOrigin.push(scaleAndTranslate(heartPosition(i), 150, 9, 0, 0));
    for (i = 0; i < Math.PI * 2; i += 0.3) pointsOrigin.push(scaleAndTranslate(heartPosition(i), 90, 5, 0, 0));
    var heartPointsCount = pointsOrigin.length;

    var targetPoints = [];
    var pulse = function (kx, ky) {
        for (i = 0; i < pointsOrigin.length; i++) {
            targetPoints[i] = [];
            targetPoints[i][0] = kx * pointsOrigin[i][0] + width / 2;
            targetPoints[i][1] = ky * pointsOrigin[i][1] + height / 2;
        }
    };

    var e = [];
    for (i = 0; i < heartPointsCount; i++) {
        var x = rand() * width;
        var y = rand() * height;
        e[i] = {
            vx: 0, vy: 0, R: 2,
            speed: rand() + 5,
            q: ~~(rand() * heartPointsCount),
            D: 2 * (i % 2) - 1,
            force: 0.2 * rand() + 0.7,
            f: "hsla(0," + ~~(40 * rand() + 60) + "%," + ~~(60 * rand() + 20) + "%,.3)",
            trace: []
        };
        for (var k = 0; k < 20; k++) e[i].trace[k] = {x: x, y: y};
    }

    var config = { traceK: 0.4 };

    function getHumanHeartbeatScale(ms) {
        var period = (ms / 1200) % 1.0;
        if (period < 0.12) {
            return 1 + Math.sin((period / 0.12) * Math.PI) * 0.18;
        } else if (period < 0.22) {
            return 1;
        } else if (period < 0.40) {
            return 1 + Math.sin(((period - 0.22) / 0.18) * Math.PI) * 0.32;
        } else {
            return 1;
        }
    }

    var loop = function () {
        var currentTime = Date.now();
        if (!isHeartStarted) {
            drawUniverse();
        } else {
            var pulseScale = getHumanHeartbeatScale(currentTime);
            pulse(pulseScale, pulseScale);
            ctx.fillStyle = "rgba(0,0,0,.1)";
            ctx.fillRect(0, 0, width, height);
            for (i = e.length; i--;) {
                var u = e[i];
                var q = targetPoints[u.q];
                var dx = u.trace[0].x - q[0];
                var dy = u.trace[0].y - q[1];
                var length = Math.sqrt(dx * dx + dy * dy);
                if (10 > length) {
                    if (0.95 < rand()) {
                        u.q = ~~(rand() * heartPointsCount);
                    } else {
                        if (0.99 < rand()) { u.D *= -1; }
                        u.q += u.D;
                        u.q %= heartPointsCount;
                        if (0 > u.q) { u.q += heartPointsCount; }
                    }
                }
                u.vx += -dx / length * u.speed;
                u.vy += -dy / length * u.speed;
                u.trace[0].x += u.vx;
                u.trace[0].y += u.vy;
                u.vx *= u.force;
                u.vy *= u.force;
                for (k = 0; k < u.trace.length - 1;) {
                    var T = u.trace[k];
                    var N = u.trace[++k];
                    N.x -= config.traceK * (N.x - T.x);
                    N.y -= config.traceK * (N.y - T.y);
                }
                ctx.fillStyle = u.f;
                for (k = 0; k < u.trace.length; k++) {
                    ctx.fillRect(u.trace[k].x, u.trace[k].y, 1, 1);
                }
            }
        }
        window.requestAnimationFrame(loop, canvas);
    };

    window.addEventListener('click', function () {
        if (!isHeartStarted) {
            isHeartStarted = true;
            ctx.fillStyle = "rgba(0,0,0,1)";
            ctx.fillRect(0, 0, width, height);
        }
    });

    window.addEventListener('touchstart', function (e) {
        e.preventDefault();
        if (!isHeartStarted) {
            isHeartStarted = true;
            ctx.fillStyle = "rgba(0,0,0,1)";
            ctx.fillRect(0, 0, width, height);
        }
    }, { passive: false });

    loop();
};

/* Khởi động  */
var s = document.readyState;
if (s === 'complete' || s === 'loaded' || s === 'interactive') init();
else document.addEventListener('DOMContentLoaded', init, false);
/* nguyên thích huyền */