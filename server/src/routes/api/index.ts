import { Hono } from "hono";
import { publicGalleryMediaRoute } from "./gallery-media-route";
import { publicContactInquiryRoute } from "./contact-inquiry-route";
import { publicPageRoute } from "./page-route";
import { publicNewsRoute } from "./news-route";
import { publicAnalyticsRoute } from "./analytics-route";
import { publicPartnersRoute } from "./partners-route";
import { publicCalendarRoute } from "./calendar-route";
import { publicPopupPromotedRoute } from "./popup-promoted-route";
import { publicVirtualTourRoute } from "./virtual-tour-route";
import { publicChatbotRoute } from "./chatbot-route";
import { publicSiteSettingsRoute } from "./site-settings-route";
import type { SessionVariables } from "../../types/hono-context";

export const apiRoute = new Hono<{ Variables: SessionVariables }>();

apiRoute.route("/pages", publicPageRoute);
apiRoute.route("/gallery-images", publicGalleryMediaRoute);
apiRoute.route("/news", publicNewsRoute);
apiRoute.route("/partners", publicPartnersRoute);
apiRoute.route("/calendar", publicCalendarRoute);
apiRoute.route("/popup-promoted", publicPopupPromotedRoute);
apiRoute.route("/contact", publicContactInquiryRoute);
apiRoute.route("/analytics", publicAnalyticsRoute);
apiRoute.route("/virtual-tours", publicVirtualTourRoute);
apiRoute.route("/chatbot", publicChatbotRoute);
apiRoute.route("/site-settings", publicSiteSettingsRoute);
