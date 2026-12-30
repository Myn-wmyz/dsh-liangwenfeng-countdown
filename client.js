window.__ModuleLoader__.load({
  id: '@local/liangwenfeng-countdown',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'liangwenfengCountdown';
    const TITLE_ID = 'liangwenfeng-countdown-title';
    const COUNTDOWN_ID = 'liangwenfeng-countdown-time';
    const ENDS_ID = 'liangwenfeng-countdown-ends';
    const HOUR = 60 * 60 * 1000;

    // Chinese public holidays, from the State Council notices for 2026 and 2027.
    // Adjusted weekend workdays remain off-peak because weekends are always off-peak.
    const HOLIDAY_RANGES = [
      ['2026-01-01', '2026-01-03'],
      ['2026-02-15', '2026-02-23'],
      ['2026-04-04', '2026-04-06'],
      ['2026-05-01', '2026-05-05'],
      ['2026-06-19', '2026-06-21'],
      ['2026-09-25', '2026-09-27'],
      ['2026-10-01', '2026-10-07'],
      ['2027-01-01', '2027-01-03'],
      ['2027-02-05', '2027-02-13'],
      ['2027-04-03', '2027-04-05'],
      ['2027-05-01', '2027-05-05'],
      ['2027-06-09', '2027-06-09'],
      ['2027-09-15', '2027-09-15'],
      ['2027-10-01', '2027-10-07'],
    ];

    const holidays = new Set();
    for (const [start, end] of HOLIDAY_RANGES) {
      const [sy, sm, sd] = start.split('-').map(Number);
      const [ey, em, ed] = end.split('-').map(Number);
      const last = Date.UTC(ey, em - 1, ed);
      for (let day = Date.UTC(sy, sm - 1, sd); day <= last; day += 24 * HOUR) {
        holidays.add(new Date(day).toISOString().slice(0, 10));
      }
    }

    const beijingParts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });

    function getPeak(nowMs) {
      const values = {};
      for (const part of beijingParts.formatToParts(new Date(nowMs))) {
        if (part.type !== 'literal') values[part.type] = Number(part.value);
      }
      const { year, month, day, hour, minute, second } = values;
      const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (weekday === 0 || weekday === 6 || holidays.has(key)) return null;

      const minuteOfDay = hour * 60 + minute;
      let endMinute = null;
      let part = null;
      if (minuteOfDay >= 9 * 60 && minuteOfDay < 12 * 60) {
        endMinute = 12 * 60;
        part = 'morning';
      } else if (minuteOfDay >= 14 * 60 && minuteOfDay < 18 * 60) {
        endMinute = 18 * 60;
        part = 'afternoon';
      }
      if (endMinute === null) return null;

      const endAt = Date.UTC(year, month - 1, day, endMinute / 60, endMinute % 60) - 8 * HOUR;
      const remainingMs = endAt - nowMs;
      if (remainingMs <= 0) return null;
      return {
        part,
        endAt,
        endLabel: `${String(Math.floor(endMinute / 60)).padStart(2, '0')}:${String(endMinute % 60).padStart(2, '0')}`,
        remainingMs,
      };
    }

    function formatRemaining(remainingMs) {
      const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      return [hours, minutes, seconds].map(value => String(value).padStart(2, '0')).join(':');
    }

    const dictionaries = {
      'zh-CN': {
        badge: '梁文峰时期 · 高峰',
        until: '距离梁文谷还有',
        endsAt: '北京时间 {time} 结束',
        dismiss: '收起',
        announce: '梁文峰时期，距离结束还有约 {minutes} 分钟。',
      },
      zh: {
        badge: '梁文峰时期 · 高峰',
        until: '距离梁文谷还有',
        endsAt: '北京时间 {time} 结束',
        dismiss: '收起',
        announce: '梁文峰时期，距离结束还有约 {minutes} 分钟。',
      },
      'en-US': {
        badge: 'Liang Wenfeng period · Peak',
        until: 'Time until Liang Wengu',
        endsAt: 'Ends at {time} Beijing time',
        dismiss: 'Dismiss',
        announce: 'Liang Wenfeng period: about {minutes} minutes remain.',
      },
      en: {
        badge: 'Liang Wenfeng period · Peak',
        until: 'Time until Liang Wengu',
        endsAt: 'Ends at {time} Beijing time',
        dismiss: 'Dismiss',
        announce: 'Liang Wenfeng period: about {minutes} minutes remain.',
      },
    };

    return {
      inject: ['slots', 'locale'],
      __schedule: { getPeak, formatRemaining, HOLIDAY_RANGES },
      apply(ctx) {
        for (const [locale, dictionary] of Object.entries(dictionaries)) {
          ctx.effect(() => ctx.locale.register(NS, locale, dictionary));
        }

        function Reminder() {
          const [now, setNow] = React.useState(() => Date.now());
          const [openedDuringPeak] = React.useState(() => getPeak(now));
          const [dismissed, setDismissed] = React.useState(false);
          const [, refreshLocale] = React.useState(0);
          const [announcement, setAnnouncement] = React.useState('');
          const previousFocus = React.useRef(null);
          const peak = getPeak(now);
          const visible = openedDuringPeak !== null && peak !== null && !dismissed;

          React.useEffect(() => ctx.locale.subscribe(() => refreshLocale(value => value + 1)), []);
          React.useEffect(() => {
            if (!visible) return undefined;
            previousFocus.current = document.activeElement;
            const timer = setInterval(() => setNow(Date.now()), 500);
            return () => clearInterval(timer);
          }, [visible]);
          React.useEffect(() => {
            if (!visible) return undefined;
            const onKeyDown = event => {
              if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
              if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
              setDismissed(true);
            };
            window.addEventListener('keydown', onKeyDown);
            return () => window.removeEventListener('keydown', onKeyDown);
          }, [visible]);
          React.useEffect(() => {
            if (!openedDuringPeak) return undefined;
            const timer = setTimeout(() => {
              const minutes = Math.max(1, Math.ceil(openedDuringPeak.remainingMs / 60000));
              setAnnouncement(
                ctx.locale.bind(NS)('announce').replace('{minutes}', String(minutes))
              );
            }, 100);
            return () => clearTimeout(timer);
          }, [openedDuringPeak]);

          if (!visible) return null;

          const t = ctx.locale.bind(NS);
          const countdown = formatRemaining(peak.remainingMs);
          const endsAt = t('endsAt').replace('{time}', peak.endLabel);
          const dismiss = () => {
            setDismissed(true);
            const target = previousFocus.current;
            if (target && typeof target.focus === 'function') {
              setTimeout(() => {
                if (target.isConnected) target.focus();
              }, 0);
            }
          };

          return h(
            'section',
            {
              role: 'dialog',
              'aria-modal': 'false',
              'aria-labelledby': TITLE_ID,
              'aria-describedby': `${COUNTDOWN_ID} ${ENDS_ID}`,
              'data-liangwenfeng-countdown': '',
              style: {
                position: 'fixed',
                right: '24px',
                bottom: '24px',
                zIndex: 1000,
                width: 'min(372px, calc(100vw - 24px))',
                boxSizing: 'border-box',
                padding: '16px',
                borderRadius: '14px',
                border: '1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l1))',
                background: 'var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1))',
                color: 'var(--dsw-alias-label-primary)',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.18)',
                pointerEvents: 'none',
                fontFamily: 'inherit',
              },
            },
            h(
              'div',
              {
                role: 'status',
                'aria-live': 'polite',
                'aria-atomic': 'true',
                style: {
                  position: 'absolute',
                  width: '1px',
                  height: '1px',
                  padding: 0,
                  margin: '-1px',
                  overflow: 'hidden',
                  clip: 'rect(0, 0, 0, 0)',
                  whiteSpace: 'nowrap',
                  border: 0,
                },
              },
              announcement
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  marginBottom: '12px',
                },
              },
              h(
                'div',
                {
                  id: TITLE_ID,
                  style: {
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    color: 'var(--dsw-alias-label-primary)',
                    fontSize: '12px',
                    fontWeight: 650,
                    letterSpacing: '0.03em',
                  },
                },
                h('span', {
                  'aria-hidden': true,
                  style: {
                    display: 'inline-block',
                    width: '7px',
                    height: '7px',
                    borderRadius: '999px',
                    background: 'var(--dsw-alias-state-warn-primary)',
                  },
                }),
                t('badge')
              ),
              h(
                'button',
                {
                  type: 'button',
                  'aria-label': t('dismiss'),
                  title: t('dismiss'),
                  onClick: dismiss,
                  style: {
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '28px',
                    height: '28px',
                    padding: 0,
                    border: 0,
                    borderRadius: '7px',
                    background: 'transparent',
                    color: 'var(--dsw-alias-label-primary)',
                    font: 'inherit',
                    fontSize: '20px',
                    lineHeight: 1,
                    cursor: 'pointer',
                    pointerEvents: 'auto',
                  },
                },
                '×'
              )
            ),
            h(
              'div',
              {
                style: {
                  color: 'var(--dsw-alias-label-primary)',
                  fontSize: '13px',
                  lineHeight: 1.5,
                  marginBottom: '3px',
                },
              },
              t('until')
            ),
            h(
              'div',
              {
                id: COUNTDOWN_ID,
                style: {
                  fontSize: '32px',
                  fontWeight: 650,
                  lineHeight: 1.25,
                  letterSpacing: '-0.02em',
                  fontVariantNumeric: 'tabular-nums',
                },
              },
              countdown
            ),
            h(
              'div',
              {
                id: ENDS_ID,
                style: {
                  color: 'var(--dsw-alias-label-primary)',
                  fontSize: '12px',
                  lineHeight: 1.5,
                  marginTop: '7px',
                },
              },
              endsAt
            )
          );
        }

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'liangwenfeng-countdown',
              order: 80,
              label: '梁文峰倒计时',
            },
            Reminder
          )
        );
      },
    };
  },
});
