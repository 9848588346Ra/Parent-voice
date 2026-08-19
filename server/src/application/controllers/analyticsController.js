import { Feedback } from '../../infrastructure/database/models/index.js';

/**
 * Approximate B.S. month label from a Gregorian calendar month (1–12).
 * Good enough for FYP charts labelled with Nepali academic months.
 */
const GREGORIAN_MONTH_TO_NEPALI = {
  1: 'Magh',
  2: 'Falgun',
  3: 'Chaitra',
  4: 'Baisakh',
  5: 'Jestha',
  6: 'Ashadh',
  7: 'Shrawan',
  8: 'Bhadra',
  9: 'Ashwin',
  10: 'Kartik',
  11: 'Mangsir',
  12: 'Poush',
};

const ACADEMIC_MONTH_ORDER = [
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
  'Baisakh',
  'Jestha',
  'Ashadh',
];

function hoursFromMs(ms) {
  if (ms == null || Number.isNaN(ms)) return null;
  return Number((ms / (1000 * 60 * 60)).toFixed(2));
}

function orderMonthRows(rows, valueKey) {
  if (!rows.length) return [];
  const byLabel = Object.fromEntries(rows.map((r) => [r.month, r]));
  return ACADEMIC_MONTH_ORDER.filter((month) => byLabel[month]).map((month) => ({
    month,
    [valueKey]: byLabel[month][valueKey],
    ...(byLabel[month].count != null ? { count: byLabel[month].count } : {}),
  }));
}

/**
 * GET /api/staff/analytics
 * All figures come from MongoDB aggregation pipelines.
 */
export async function getAnalytics(req, res, next) {
  try {
    const [
      satisfactionByMonth,
      volumeByMonth,
      topicDistribution,
      avgResponse,
      responseByMonth,
      statusBreakdown,
    ] = await Promise.all([
      Feedback.aggregate([
        {
          $group: {
            _id: { month: { $month: '$submittedAt' }, year: { $year: '$submittedAt' } },
            avgSatisfaction: { $avg: '$satisfactionRating' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Feedback.aggregate([
        {
          $group: {
            _id: { month: { $month: '$submittedAt' }, year: { $year: '$submittedAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Feedback.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Feedback.aggregate([
        { $match: { respondedAt: { $ne: null } } },
        {
          $project: {
            responseMs: { $subtract: ['$respondedAt', '$submittedAt'] },
          },
        },
        {
          $group: {
            _id: null,
            avgMs: { $avg: '$responseMs' },
            count: { $sum: 1 },
            minMs: { $min: '$responseMs' },
            maxMs: { $max: '$responseMs' },
          },
        },
      ]),
      Feedback.aggregate([
        { $match: { respondedAt: { $ne: null } } },
        {
          $project: {
            month: { $month: '$submittedAt' },
            year: { $year: '$submittedAt' },
            responseMs: { $subtract: ['$respondedAt', '$submittedAt'] },
          },
        },
        {
          $group: {
            _id: { month: '$month', year: '$year' },
            avgMs: { $avg: '$responseMs' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Feedback.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const satisfactionRows = satisfactionByMonth.map((row) => ({
      month: GREGORIAN_MONTH_TO_NEPALI[row._id.month] || `Month ${row._id.month}`,
      year: row._id.year,
      avgSatisfaction: Number(row.avgSatisfaction.toFixed(2)),
      count: row.count,
    }));

    const volumeRows = volumeByMonth.map((row) => ({
      month: GREGORIAN_MONTH_TO_NEPALI[row._id.month] || `Month ${row._id.month}`,
      year: row._id.year,
      count: row.count,
    }));

    const responseTrendRows = responseByMonth.map((row) => ({
      month: GREGORIAN_MONTH_TO_NEPALI[row._id.month] || `Month ${row._id.month}`,
      year: row._id.year,
      avgHours: hoursFromMs(row.avgMs),
      count: row.count,
    }));

    // Collapse to one point per Nepali month label for the academic chart axis.
    const satisfactionChart = orderMonthRows(
      Object.values(
        satisfactionRows.reduce((acc, row) => {
          if (!acc[row.month]) acc[row.month] = { month: row.month, avgSatisfaction: row.avgSatisfaction, count: row.count };
          else {
            const total = acc[row.month].count + row.count;
            acc[row.month].avgSatisfaction = Number(
              (
                (acc[row.month].avgSatisfaction * acc[row.month].count +
                  row.avgSatisfaction * row.count) /
                total
              ).toFixed(2)
            );
            acc[row.month].count = total;
          }
          return acc;
        }, {})
      ),
      'avgSatisfaction'
    );

    const volumeChart = orderMonthRows(
      Object.values(
        volumeRows.reduce((acc, row) => {
          if (!acc[row.month]) acc[row.month] = { month: row.month, count: 0 };
          acc[row.month].count += row.count;
          return acc;
        }, {})
      ),
      'count'
    );

    const responseTrendChart = orderMonthRows(
      Object.values(
        responseTrendRows.reduce((acc, row) => {
          if (!acc[row.month]) {
            acc[row.month] = { month: row.month, avgHours: row.avgHours, count: row.count };
          } else {
            const total = acc[row.month].count + row.count;
            acc[row.month].avgHours = Number(
              (
                (acc[row.month].avgHours * acc[row.month].count + row.avgHours * row.count) /
                total
              ).toFixed(2)
            );
            acc[row.month].count = total;
          }
          return acc;
        }, {})
      ),
      'avgHours'
    );

    const responseStats = avgResponse[0] || null;

    res.json({
      analytics: {
        avgSatisfaction:
          satisfactionRows.length === 0
            ? null
            : Number(
                (
                  satisfactionRows.reduce((sum, r) => sum + r.avgSatisfaction * r.count, 0) /
                  satisfactionRows.reduce((sum, r) => sum + r.count, 0)
                ).toFixed(2)
              ),
        totalFeedback: volumeRows.reduce((sum, r) => sum + r.count, 0),
        avgResponseHours: responseStats ? hoursFromMs(responseStats.avgMs) : null,
        respondedCount: responseStats?.count || 0,
        minResponseHours: responseStats ? hoursFromMs(responseStats.minMs) : null,
        maxResponseHours: responseStats ? hoursFromMs(responseStats.maxMs) : null,
        satisfactionByMonth: satisfactionChart,
        volumeByMonth: volumeChart,
        responseTimeByMonth: responseTrendChart,
        topicDistribution: topicDistribution.map((t) => ({
          category: t._id,
          count: t.count,
        })),
        statusBreakdown: Object.fromEntries(
          statusBreakdown.map((s) => [s._id, s.count])
        ),
      },
    });
  } catch (err) {
    next(err);
  }
}
