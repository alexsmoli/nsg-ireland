/** Middle of the Kerry International Dark Sky Reserve, near Ballinskelligs */
const RESERVE = { lat: 51.84, lon: -10.2 };

/** Cloud cover in percent, rain in mm per hour, fog yes or no */
export type Weather = { cloud: number; rain: number; fog: boolean };

/** The coming night as a whole; `end` is its last hour */
export type Night = Weather & { end: number };

/** The hours around the moon's 22:00 in which people look at the sky, Irish time */
const NIGHT_HOURS = [22, 23, 0, 1, 2];

const irishHour = (time: number) =>
  Number(
    new Date(time).toLocaleTimeString("en-IE", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: "Europe/Dublin",
    })
  );

const average = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

type Answer = {
  properties: {
    timeseries: {
      time: string;
      data: {
        instant: { details: { cloud_area_fraction?: number } };
        next_1_hours?: {
          summary: { symbol_code: string };
          details: { precipitation_amount?: number };
        };
      };
    }[];
  };
};

const load = async (): Promise<Night | null> => {
  try {
    const res = await fetch(
      `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${RESERVE.lat}&lon=${RESERVE.lon}`,
      {
        // MET Norway asks sites to name themselves
        headers: { "User-Agent": "nightskyguidesireland.ie" },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!res.ok) throw new Error(`forecast answered ${res.status}`);
    const { timeseries } = ((await res.json()) as Answer).properties;
    const hours: (Weather & { time: number })[] = [];
    for (const { time, data } of timeseries) {
      const start = Date.parse(time);
      if (!NIGHT_HOURS.includes(irishHour(start))) {
        if (hours.length) break; // the first night is complete
        continue;
      }
      const next = data.next_1_hours;
      if (!next) break;
      const symbol = next.summary.symbol_code;
      hours.push({
        time: start,
        cloud: data.instant.details.cloud_area_fraction ?? 0,
        // Snow is rare in Kerry and only counts as clouds
        rain: symbol.includes("snow")
          ? 0
          : next.details.precipitation_amount ?? 0,
        fog: symbol.includes("fog"),
      });
    }
    if (!hours.length) return null;
    return {
      end: hours[hours.length - 1].time,
      cloud: Math.round(average(hours.map(({ cloud }) => cloud))),
      rain: Number(average(hours.map(({ rain }) => rain)).toFixed(1)),
      fog: hours.filter(({ fog }) => fog).length * 2 >= hours.length,
    };
  } catch (error) {
    // A weather outage must never stop the site from being published
    console.warn("[weather] forecast skipped:", error);
    return null;
  }
};

let cached: Promise<Night | null> | undefined;

/**
 * Tonight's weather from MET Norway, fetched once per build (daily) and written into
 * the page, so visitors never contact the weather service.
 */
export const getNight = () => (cached ??= load());
