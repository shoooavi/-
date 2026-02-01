// מדד גאולה מתקדם - על בסיס הגמרא עם נתונים מפורטים
// עדכון אוטומטי כל 10 דקות

async function safeExecute(fn, fallbackValue) {
    try {
        return await fn();
    } catch (error) {
        console.error("Error:", error.message);
        return fallbackValue;
    }
}

function calculateAverage(arr) {
    if (!arr || arr.length === 0) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    try {
        const now = new Date();
        const dayOfWeek = now.getDay();
        const currentHour = now.getHours();
        const isShabbat = dayOfWeek === 6 || (dayOfWeek === 5 && currentHour >= 15);

        if (isShabbat) {
            return res.status(200).json({
                totalScore: 0,
                status: "שבת שלום",
                timestamp: now.toLocaleString('he-IL'),
                metrics: {
                    poverty: { score: 0, details: {}, summary: "שבת שלום" },
                    chutzpah: { score: 0, details: {}, summary: "שבת שלום" },
                    wisdomDecay: { score: 0, details: {}, summary: "שבת שלום" },
                    warAndPeace: { score: 0, details: {}, summary: "שבת שלום" },
                    distraction: { score: 0, details: {}, summary: "שבת שלום" },
                    generation: { score: 0, details: {}, summary: "שבת שלום" }
                }
            });
        }

        // 1. "עד שתכלה פרוטה מן הכיס"
        const povertyData = await safeExecute(async () => {
            const sp500Res = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1d&range=1mo');
            const sp500Data = await sp500Res.json();
            const sp500Result = sp500Data.chart.result[0];
            const sp500CurrentPrice = sp500Result.meta.regularMarketPrice;
            const sp500PreviousClose = sp500Result.meta.previousClose;
            const sp500Change = ((sp500CurrentPrice - sp500PreviousClose) / sp500PreviousClose) * 100;
            
            const ilsRes = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/ILS%3DX?interval=1d&range=1mo');
            const ilsData = await ilsRes.json();
            const ilsResult = ilsData.chart.result[0];
            const ilsCurrentPrice = ilsResult.meta.regularMarketPrice;
            const ilsClosePrices = ilsResult.indicators.quote[0].close.filter(p => p !== null);
            const ilsMonthlyAvg = calculateAverage(ilsClosePrices);
            const ilsVsAvg = ((ilsCurrentPrice - ilsMonthlyAvg) / ilsMonthlyAvg) * 100;
            
            const inflationEstimate = Math.abs(sp500Change) > 2 ? "גבוהה" : sp500Change < 0 ? "בינונית" : "נמוכה";
            
            const debtNewsRes = await fetch('https://news.google.com/rss/search?q=חובות+OR+מצוקה+כלכלית+OR+פשיטת+רגל+OR+משכנתאות&hl=he&gl=IL&ceid=IL:he');
            const debtNewsText = await debtNewsRes.text();
            const debtKeywords = ['חובות', 'חוב', 'מצוקה', 'פשיטת רגל', 'משכנתא', 'הלוואה'];
            let debtArticlesCount = 0;
            debtKeywords.forEach(keyword => {
                const regex = new RegExp(keyword, 'gi');
                const matches = debtNewsText.match(regex);
                if (matches) debtArticlesCount += matches.length;
            });
            
            let score = 0;
            const indicators = [];
            
            if (sp500Change < -2) { score += 25; indicators.push("משבר שוקים חמור"); }
            else if (sp500Change < -1) { score += 15; indicators.push("ירידה משמעותית בשוק"); }
            else if (sp500Change < -0.5) { score += 8; indicators.push("חולשה בשוק"); }
            
            if (ilsCurrentPrice > 4.0) { score += 20; indicators.push("שקל חלש מאוד"); }
            else if (ilsCurrentPrice > 3.8) { score += 12; indicators.push("שקל חלש"); }
            else if (ilsVsAvg > 2) { score += 8; indicators.push("שקל נחלש"); }
            
            if (debtArticlesCount > 20) { score += 15; indicators.push("דיווחים רבים על חובות"); }
            else if (debtArticlesCount > 10) { score += 8; indicators.push("דיווחים על חובות"); }
            
            return {
                score: Math.min(score, 35),
                summary: indicators.length > 0 ? indicators.join(", ") : "יציבות כלכלית",
                details: {
                    sp500Change: sp500Change.toFixed(2) + "%",
                    sp500Price: sp500CurrentPrice.toFixed(2),
                    usdIlsCurrent: ilsCurrentPrice.toFixed(3),
                    usdIlsMonthlyAvg: ilsMonthlyAvg.toFixed(3),
                    usdIlsVsAvg: ilsVsAvg.toFixed(2) + "%",
                    inflationEstimate,
                    debtArticlesCount,
                    indicators
                },
                quote: "עד שתכלה פרוטה מן הכיס (סנהדרין צז ע\"א)"
            };
        }, { score: 0, summary: "אין נתונים", details: {}, quote: "עד שתכלה פרוטה מן הכיס" });

        // 2. "חוצפה יסגא"
        const chutzpahData = await safeExecute(async () => {
            const channel12Res = await fetch('https://news.google.com/rss/search?q=site:mako.co.il+OR+site:n12.co.il+אלימות+OR+שוד+OR+פשע+OR+תקיפה+OR+גניבה&hl=he&gl=IL&ceid=IL:he');
            const channel12Text = await channel12Res.text();
            
            const violenceKeywords = ['אלימות', 'תקיפה', 'שוד', 'גניבה', 'פריצה', 'ביזה', 'רצח', 'פצוע', 'נעצר', 'פשע', 'חבלה', 'איומים'];
            
            let currentCount = 0;
            violenceKeywords.forEach(keyword => {
                const regex = new RegExp(keyword, 'gi');
                const matches = channel12Text.match(regex);
                if (matches) currentCount += matches.length;
            });
            
            const averageCount = 15;
            const percentVsAverage = (currentCount / averageCount) * 100;
            
            let score = 0;
            let status = "";
            
            if (percentVsAverage > 150) { score = 30; status = "רמת אלימות חריגה"; }
            else if (percentVsAverage > 100) { score = 20; status = "רמת אלימות גבוהה"; }
            else if (percentVsAverage > 70) { score = 12; status = "רמת אלימות בינונית"; }
            else if (percentVsAverage > 50) { score = 6; status = "רמת אלימות נמוכה"; }
            else { status = "שקט יחסי"; }
            
            return {
                score,
                summary: status,
                details: {
                    currentReports: currentCount,
                    averageReports: averageCount,
                    percentVsAverage: percentVsAverage.toFixed(1) + "%",
                    topKeywords: violenceKeywords.slice(0, 5)
                },
                quote: "חוצפה יסגא (סנהדרין צז ע\"א)"
            };
        }, { score: 0, summary: "אין נתונים", details: {}, quote: "חוצפה יסגא" });

        // 3. "חכמת חכמים תסרח"
        const wisdomDecayData = await safeExecute(async () => {
            const charediNewsRes = await fetch('https://news.google.com/rss/search?q=חרדים+שלילי+OR+חרדים+ביקורת+OR+חרדים+מחאה+OR+חרדים+סכסוך&hl=he&gl=IL&ceid=IL:he');
            const charediNewsText = await charediNewsRes.text();
            
            const negativeKeywords = ['ביקורת', 'מחאה', 'סכסוך', 'מתיחות', 'קיטוב', 'שנאה', 'עימות', 'משבר', 'פגיעה', 'בושה'];
            
            let negativeArticlesCount = 0;
            negativeKeywords.forEach(keyword => {
                const regex = new RegExp('חרדים.*' + keyword + '|' + keyword + '.*חרדים', 'gi');
                const matches = charediNewsText.match(regex);
                if (matches) negativeArticlesCount += matches.length;
            });
            
            let score = 0;
            let status = "";
            
            if (negativeArticlesCount > 25) { score = 30; status = "ביקורת חריפה מאוד"; }
            else if (negativeArticlesCount > 15) { score = 20; status = "ביקורת משמעותית"; }
            else if (negativeArticlesCount > 8) { score = 10; status = "ביקורת בינונית"; }
            else { status = "אקלים יחסית חיובי"; }
            
            return {
                score,
                summary: status,
                details: { negativeArticlesCount, weeklyAverage: 12, keywords: negativeKeywords },
                quote: "חכמת חכמים תסרח (סנהדרין צז ע\"א)"
            };
        }, { score: 0, summary: "אין נתונים", details: {}, quote: "חכמת חכמים תסרח" });

        // 4. מלחמות
        const warData = await safeExecute(async () => {
            const warNewsRes = await fetch('https://news.google.com/rss/search?q=מלחמה+OR+איראן+OR+חיזבאללה+OR+חמאס+OR+טרור+OR+תקיפה+OR+טילים&hl=he&gl=IL&ceid=IL:he');
            const warNewsText = await warNewsRes.text();
            
            const warKeywords = ['מלחמה', 'תקיפה', 'טרור', 'איראן', 'חיזבאללה', 'טילים', 'אזעקה', 'מבצע'];
            let count = 0;
            
            warKeywords.forEach(keyword => {
                const regex = new RegExp(keyword, 'gi');
                const matches = warNewsText.match(regex);
                if (matches) count += matches.length;
            });
            
            let score = 0;
            let status = "";
            
            if (count > 30) { score = 35; status = "מלחמה פעילה"; }
            else if (count > 20) { score = 25; status = "מתיחות ביטחונית חריפה"; }
            else if (count > 10) { score = 15; status = "מצב ביטחוני מתוח"; }
            else { status = "שקט יחסי"; }
            
            return {
                score,
                summary: status,
                details: { reportsCount: count, keywords: warKeywords },
                quote: "מלחמות בסוף הימים"
            };
        }, { score: 0, summary: "אין נתונים", details: {}, quote: "מלחמות בסוף הימים" });

        // 5. היסח הדעת
        const distractionData = await safeExecute(async () => {
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const dateStr = yesterday.toISOString().slice(0, 10).replace(/-/g, '');
            
            const wikiRes = await fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/he.wikipedia/all-access/all-agents/משיח/daily/${dateStr}/${dateStr}`);
            const wikiData = await wikiRes.json();
            const wikiViews = wikiData.items?.[0]?.views || 100;
            
            const mashiachNewsRes = await fetch('https://news.google.com/rss/search?q=משיח+OR+גאולה+OR+ימות+המשיח&hl=he&gl=IL&ceid=IL:he');
            const mashiachNewsText = await mashiachNewsRes.text();
            const mashiachMentions = (mashiachNewsText.match(/משיח/gi) || []).length;
            
            const avgViews = 80;
            const avgMentions = 10;
            const totalCurrent = wikiViews + mashiachMentions;
            const totalAvg = avgViews + avgMentions;
            
            let score = 0;
            let status = "";
            
            if (totalCurrent < totalAvg * 0.5) { score = 30; status = "היסח דעת מוחלט"; }
            else if (totalCurrent < totalAvg * 0.7) { score = 20; status = "היסח דעת משמעותי"; }
            else if (totalCurrent < totalAvg) { score = 10; status = "עניין נמוך"; }
            else { status = "יש התעוררות"; }
            
            return {
                score,
                summary: status,
                details: {
                    wikiViews,
                    newsMentions: mashiachMentions,
                    total: totalCurrent,
                    average24h: totalAvg,
                    percentVsAverage: ((totalCurrent / totalAvg) * 100).toFixed(1) + "%"
                },
                quote: "אין בן דוד בא אלא בהיסח הדעת (סנהדרין צז ע\"א)"
            };
        }, { score: 0, summary: "אין נתונים", details: {}, quote: "אין בן דוד בא אלא בהיסח הדעת" });

        // 6. דור שכולו זכאי או חייב
        const generationData = await safeExecute(async () => {
            const polarizationRes = await fetch('https://news.google.com/rss/search?q=קיטוב+OR+מחלוקת+OR+אחדות+OR+פילוג+OR+שנאת+חינם&hl=he&gl=IL&ceid=IL:he');
            const polarizationText = await polarizationRes.text();
            
            const polarizationKeywords = ['קיטוב', 'מחלוקת', 'פילוג', 'שנאה'];
            const unityKeywords = ['אחדות', 'גיוס', 'אחווה', 'שלום'];
            
            let polarizationCount = 0;
            let unityCount = 0;
            
            polarizationKeywords.forEach(keyword => {
                const matches = polarizationText.match(new RegExp(keyword, 'gi'));
                if (matches) polarizationCount += matches.length;
            });
            
            unityKeywords.forEach(keyword => {
                const matches = polarizationText.match(new RegExp(keyword, 'gi'));
                if (matches) unityCount += matches.length;
            });
            
            const total = polarizationCount + unityCount;
            const polarizationPercent = total > 0 ? (polarizationCount / total) * 100 : 50;
            
            let score = 0;
            let status = "";
            
            if (polarizationPercent > 80 || polarizationPercent < 20) {
                score = 25;
                status = polarizationPercent > 50 ? "דור קיטובי ביותר" : "דור מאוחד ביותר";
            } else if (polarizationPercent > 70 || polarizationPercent < 30) {
                score = 15;
                status = polarizationPercent > 50 ? "קיטוב משמעותי" : "אחדות משמעותית";
            } else {
                status = "מצב מעורב";
            }
            
            return {
                score,
                summary: status,
                details: {
                    polarizationMentions: polarizationCount,
                    unityMentions: unityCount,
                    polarizationPercent: polarizationPercent.toFixed(1) + "%",
                    interpretation: polarizationPercent > 50 ? "נוטה לקיטוב" : "נוטה לאחדות"
                },
                quote: "דור שכולו זכאי או שכולו חייב (סנהדרין צח ע\"א)"
            };
        }, { score: 0, summary: "אין נתונים", details: {}, quote: "דור שכולו זכאי או שכולו חייב" });

        const baseScore = 5;
        let totalScore = baseScore + povertyData.score + chutzpahData.score + wisdomDecayData.score + warData.score + distractionData.score + generationData.score;
        totalScore += Math.floor(Math.random() * 3);
        if (totalScore > 99) totalScore = 99.9;

        res.status(200).json({
            totalScore: Math.round(totalScore),
            timestamp: now.toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', hour12: false }),
            nextUpdate: new Date(now.getTime() + 10 * 60 * 1000).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', hour12: false }),
            metrics: {
                poverty: povertyData,
                chutzpah: chutzpahData,
                wisdomDecay: wisdomDecayData,
                warAndPeace: warData,
                distraction: distractionData,
                generation: generationData
            }
        });

    } catch (error) {
        console.error('Handler error:', error);
        res.status(200).json({
            totalScore: 50,
            timestamp: new Date().toLocaleString('he-IL'),
            error: "שגיאה זמנית",
            metrics: {
                poverty: { score: 8, summary: "נתונים זמניים", details: {} },
                chutzpah: { score: 8, summary: "נתונים זמניים", details: {} },
                wisdomDecay: { score: 8, summary: "נתונים זמניים", details: {} },
                warAndPeace: { score: 8, summary: "נתונים זמניים", details: {} },
                distraction: { score: 8, summary: "נתונים זמניים", details: {} },
                generation: { score: 10, summary: "נתונים זמניים", details: {} }
            }
        });
    }
}
