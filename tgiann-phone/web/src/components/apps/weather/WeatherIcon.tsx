import {
  faCloud,
  faCloudBolt,
  faCloudMoon,
  faCloudRain,
  faCloudSun,
  faGhost,
  faMoon,
  faSmog,
  faSnowflake,
  faSun,
  type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { isDayHour, skyOf } from "@/components/home/widgets/weatherModel";

const SUN = "#ffd60a";
const MOON = "#f2f4f8";
const WHITE = "#ffffff";

/** Icon and color of a weather type at an hour: the sun keeps its yellow, everything else is white. */
function pick(weather: string, hour: number): [IconDefinition, string] {
  const day = isDayHour(hour);
  switch (skyOf(weather)) {
    case "clear":
      return day ? [faSun, SUN] : [faMoon, MOON];
    case "cloudy":
      return [day ? faCloudSun : faCloudMoon, WHITE];
    case "overcast":
      return [faCloud, WHITE];
    case "fog":
      return [faSmog, WHITE];
    case "rain":
      return [faCloudRain, WHITE];
    case "storm":
      return [faCloudBolt, WHITE];
    case "snow":
      return [faSnowflake, WHITE];
    case "spooky":
      return [faGhost, WHITE];
  }
}

export default function WeatherIcon({ weather, hour, className }: { weather: string; hour: number; className: string }) {
  const [icon, color] = pick(weather, hour);
  return <FaIcon icon={icon} className={className} style={{ color }} />;
}
