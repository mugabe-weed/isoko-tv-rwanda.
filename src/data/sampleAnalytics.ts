import type { AnalyticsDeviceSplit, AnalyticsTrafficPoint } from '../types';

/**
 * Sample Analytics Data for the Admin Preview Dashboard.
 * DISCLAIMER: These figures are demonstration sample data only.
 * They are NOT connected to live Google Analytics or YouTube Analytics.
 */

export const SAMPLE_TRAFFIC_7D: AnalyticsTrafficPoint[] = [
  { date: 'Nov 17', visitors: 420, pageViews: 1180, videoClicks: 310 },
  { date: 'Nov 18', visitors: 510, pageViews: 1420, videoClicks: 390 },
  { date: 'Nov 19', visitors: 485, pageViews: 1310, videoClicks: 355 },
  { date: 'Nov 20', visitors: 690, pageViews: 1940, videoClicks: 560 },
  { date: 'Nov 21', visitors: 640, pageViews: 1790, videoClicks: 495 },
  { date: 'Nov 22', visitors: 580, pageViews: 1610, videoClicks: 440 },
  { date: 'Nov 23', visitors: 730, pageViews: 2050, videoClicks: 615 },
];

export const SAMPLE_TRAFFIC_30D: AnalyticsTrafficPoint[] = [
  { date: 'Oct 25', visitors: 310, pageViews: 840, videoClicks: 220 },
  { date: 'Oct 30', visitors: 540, pageViews: 1520, videoClicks: 410 },
  { date: 'Nov 04', visitors: 470, pageViews: 1290, videoClicks: 340 },
  { date: 'Nov 09', visitors: 495, pageViews: 1380, videoClicks: 375 },
  { date: 'Nov 14', visitors: 780, pageViews: 2240, videoClicks: 670 },
  { date: 'Nov 19', visitors: 610, pageViews: 1710, videoClicks: 480 },
  { date: 'Nov 23', visitors: 730, pageViews: 2050, videoClicks: 615 },
];

export const SAMPLE_TRAFFIC_90D: AnalyticsTrafficPoint[] = [
  { date: 'Sep W1', visitors: 1850, pageViews: 5120, videoClicks: 1420 },
  { date: 'Sep W3', visitors: 2420, pageViews: 6890, videoClicks: 1960 },
  { date: 'Oct W1', visitors: 2890, pageViews: 8140, videoClicks: 2310 },
  { date: 'Oct W3', visitors: 3240, pageViews: 9120, videoClicks: 2680 },
  { date: 'Nov W1', visitors: 3560, pageViews: 10040, videoClicks: 2950 },
  { date: 'Nov W3', visitors: 4055, pageViews: 11300, videoClicks: 3165 },
];

export const SAMPLE_DEVICE_DISTRIBUTION: AnalyticsDeviceSplit[] = [
  { device: 'Mobile', percentage: 68 },
  { device: 'Desktop', percentage: 24 },
  { device: 'Tablet', percentage: 8 },
];
