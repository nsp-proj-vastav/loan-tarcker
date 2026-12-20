/*
 * EMI Engine — pure calculation logic, no DOM.
 * Works in the browser (window.EmiEngine) and in Node (module.exports) for tests.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.EmiEngine = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MONTHLY_ALIASES = ["monthly", "month", "every month", "per month", "1 month", "1m"];

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /** Strict "YYYY-MM-DD" parser returning a local Date, or null if invalid (e.g. 2027-02-30). */
  function parseISODate(value) {
    if (typeof value !== "string") return null;
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    if (month < 1 || month > 12) return null;
    if (day < 1 || day > daysInMonth(year, month - 1)) return null;
    return new Date(year, month - 1, day);
  }

  function toISODate(date) {
    function pad(n) {
      return String(n).padStart(2, "0");
    }
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  /** Whole-day difference b - a, immune to DST shifts. */
  function dayDiff(a, b) {
    var ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    var ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((ub - ua) / 86400000);
  }

  function parseAmount(value) {
    if (typeof value === "number") return isFinite(value) ? value : null;
    if (typeof value !== "string") return null;
    var cleaned = value.replace(/[₹,\s]/g, "");
    if (cleaned === "" || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
    var n = Number(cleaned);
    return isFinite(n) ? n : null;
  }

  function parseCount(value) {
    if (typeof value === "number") return isFinite(value) && value >= 0 && Math.floor(value) === value ? value : null;
    if (typeof value !== "string") return null;
    var cleaned = value.trim();
    if (!/^\d+$/.test(cleaned)) return null;
    return Number(cleaned);
  }

  function cleanText(value) {
    if (value === null || value === undefined) return "";
    return String(value).trim();
  }

  function firstDefined() {
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i] !== undefined && arguments[i] !== null && arguments[i] !== "") return arguments[i];
    }
    return undefined;
  }

  /**
   * Monthly dates starting at (year, monthIndex) with the given anchor day.
   * Each month clamps to its last day, but later months return to the anchor
   * day — so the 31st becomes 28 Feb (29 in leap years), 30 Apr, then 31 May.
   */
  function monthlyDatesFrom(year, monthIndex, anchorDay, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var cursor = new Date(year, monthIndex + i, 1);
      var y = cursor.getFullYear();
      var m = cursor.getMonth();
      var day = Math.min(anchorDay, daysInMonth(y, m));
      out.push(new Date(y, m, day));
    }
    return out;
  }

  /**
   * Next calendar occurrence (today included) of a recurring day-of-month.
   * The day is clamped to the month's last day (31 → 28/29 Feb, 30 Apr…).
   * Returns "YYYY-MM-DD" or null when the day is not a valid 1–31 integer.
   */
  function nextOccurrenceISO(anchorDay, today) {
    if (typeof anchorDay !== "number" || !isFinite(anchorDay) || Math.floor(anchorDay) !== anchorDay || anchorDay < 1 || anchorDay > 31) {
      return null;
    }
    var base = startOfDay(today instanceof Date && !isNaN(today) ? today : new Date());

    function occurrenceOf(year, monthIndex) {
      var cursor = new Date(year, monthIndex, 1);
      var y = cursor.getFullYear();
      var m = cursor.getMonth();
      return new Date(y, m, Math.min(anchorDay, daysInMonth(y, m)));
    }

    var candidate = occurrenceOf(base.getFullYear(), base.getMonth());
    if (candidate < base) candidate = occurrenceOf(base.getFullYear(), base.getMonth() + 1);
    return toISODate(candidate);
  }

  /**
   * Number of recurring EMI dates that have strictly passed between the
   * baseline date and today. The baseline date itself is already reflected in
   * the workbook, and a due date counts only after it has passed — so a loan
   * due on the 20th is still at its baseline paid count on the 20th and moves
   * forward on the 21st. Each calendar month is visited exactly once and the
   * due day is clamped to the month's last day (31 → 28/29 Feb, 30 Apr…).
   */
  function countDueDatesPassed(anchorDay, baselineISO, todayISO) {
    var day = parseCount(anchorDay);
    if (day === null || day < 1 || day > 31) return 0;

    var baseline = parseISODate(baselineISO);
    var today = parseISODate(todayISO);
    if (!baseline || !today) return 0;
    if (today.getTime() <= baseline.getTime()) return 0;

    var count = 0;
    var year = baseline.getFullYear();
    var month = baseline.getMonth();
    var endYear = today.getFullYear();
    var endMonth = today.getMonth();

    while (year < endYear || (year === endYear && month <= endMonth)) {
      var due = new Date(year, month, Math.min(day, daysInMonth(year, month)));
      if (due.getTime() > baseline.getTime() && due.getTime() < today.getTime()) {
        count += 1;
      }
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }
    return count;
  }

  /**
   * Projects a loan from its immutable 19 Dec 2026 baseline to today.
   * The returned copy carries the effective paid count for the engine plus the
   * untouched baseline values, so callers can always show where the projection
   * started. The source object is never mutated.
   */
  function applyEmiProgression(raw, baselineISO, todayISO) {
    var src = raw && typeof raw === "object" ? raw : {};
    var copy = {};
    Object.keys(src).forEach(function (key) {
      copy[key] = src[key];
    });

    var total = parseCount(src.totalEmis);
    var paid = parseCount(src.paidEmis);
    var balance = parseCount(src.balanceEmis);
    var day = parseCount(src.emiDay);

    copy.baselineDate = baselineISO;
    if (paid !== null) copy.baselinePaidEmis = paid;
    if (balance !== null) copy.baselineBalanceEmis = balance;

    if (total === null || paid === null || day === null || day < 1 || day > 31) {
      copy.projectedEmis = 0;
      return copy;
    }

    /* Keep genuinely invalid source data visible to the engine's validation. */
    if (paid > total) {
      copy.projectedEmis = 0;
      return copy;
    }

    var elapsed = countDueDatesPassed(day, baselineISO, todayISO);
    var remainingAtBaseline = Math.max(total - paid, 0);
    var applied = Math.min(elapsed, remainingAtBaseline);

    copy.projectedEmis = applied;
    copy.paidEmis = Math.min(total, paid + applied);
    return copy;
  }

  /**
   * Flags workbook rows where EMI Balance does not equal
   * Total EMI Tenure − EMI Paid. The values are reported, never corrected.
   */
  function baselineDiscrepancies(rawLoans) {
    var list = Array.isArray(rawLoans) ? rawLoans : [];
    var out = [];

    list.forEach(function (raw, index) {
      if (!raw || typeof raw !== "object") return;
      var total = parseCount(raw.totalEmis);
      var paid = parseCount(raw.paidEmis);
      var balance = parseCount(raw.balanceEmis);
      if (total === null || paid === null || balance === null) return;

      var expected = total - paid;
      if (balance !== expected) {
        out.push({
          id: cleanText(firstDefined(raw.id, "loan-" + (index + 1))),
          bank: cleanText(raw.bank),
          loanName: cleanText(raw.loanName),
          totalEmis: total,
          paidEmis: paid,
          balanceEmis: balance,
          expectedBalance: expected
        });
      }
    });

    return out;
  }

  function normalizeLoan(raw, index, todayStart) {
    var src = raw && typeof raw === "object" ? raw : {};
    var errors = [];
    var warnings = [];

    var id = cleanText(firstDefined(src.id, "loan-" + (index + 1)));
    var bank = cleanText(firstDefined(src.bank, src.lender, src.bankName));
    var loanName = cleanText(firstDefined(src.loanName, src.loan, src.name));

    if (!bank) warnings.push("Bank / lender name is missing.");
    if (!loanName) warnings.push("Loan name is missing.");

    var emiAmount = parseAmount(firstDefined(src.emiAmount, src.emi));
    if (emiAmount === null || emiAmount <= 0) {
      errors.push("EMI amount is missing or invalid.");
      emiAmount = null;
    }
    var unitAmount = emiAmount === null ? 0 : emiAmount;

    var totalEmis = parseCount(firstDefined(src.totalEmis, src.totalInstallments));
    var paidEmis = parseCount(firstDefined(src.paidEmis, src.paidInstallments));
    var declaredRemaining = parseCount(src.remainingEmis);

    var emiDay = parseCount(firstDefined(src.emiDay, src.dueDay));
    if (emiDay !== null && (emiDay < 1 || emiDay > 31)) {
      errors.push("EMI due day must be between 1 and 31.");
      emiDay = null;
    }

    var frequency = cleanText(firstDefined(src.frequency, src.emiFrequency, "monthly")).toLowerCase() || "monthly";
    var frequencyIsMonthly = MONTHLY_ALIASES.indexOf(frequency) !== -1;

    var outstandingPrincipal = parseAmount(src.outstandingPrincipal);
    var schedule = [];
    var remainingCount = 0;

    var rawSchedule = src.remainingSchedule;

    if (Array.isArray(rawSchedule) && rawSchedule.length > 0) {
      /* 1. Actual remaining schedule supplied by the datasheet */
      var parsed = [];
      rawSchedule.forEach(function (entry, i) {
        var dateValue = entry;
        var amountValue = unitAmount;
        if (entry && typeof entry === "object") {
          dateValue = firstDefined(entry.date, entry.dueDate);
          if (entry.amount !== undefined && entry.amount !== null) {
            var parsedEntryAmount = parseAmount(entry.amount);
            amountValue = parsedEntryAmount === null ? NaN : parsedEntryAmount;
          }
        }
        var date = parseISODate(dateValue);
        if (!date) {
          errors.push("Remaining schedule entry " + (i + 1) + " has an invalid date.");
          return;
        }
        if (!(amountValue > 0)) {
          errors.push("Remaining schedule entry " + (i + 1) + " has an invalid amount.");
          return;
        }
        parsed.push({ date: toISODate(date), amount: amountValue });
      });
      parsed.sort(function (a, b) {
        return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      });
      schedule = parsed;
      remainingCount = schedule.length;

      if (totalEmis !== null && paidEmis !== null) {
        var implied = totalEmis - paidEmis;
        if (implied >= 0 && implied !== remainingCount) {
          warnings.push("Remaining schedule has " + remainingCount + " entries but total − paid implies " + implied + ". Using the supplied schedule.");
        }
      }
      if (declaredRemaining !== null && declaredRemaining !== remainingCount) {
        warnings.push("Remaining schedule has " + remainingCount + " entries but the datasheet lists " + declaredRemaining + " remaining EMIs. Using the supplied schedule.");
      }
    } else if (!frequencyIsMonthly) {
      errors.push('Unsupported EMI frequency "' + frequency + '". Only monthly schedules are supported.');
    } else if (totalEmis === null || paidEmis === null) {
      errors.push("Total EMIs and paid EMIs are required to calculate the remaining schedule.");
    } else if (paidEmis > totalEmis) {
      errors.push("Paid EMIs (" + paidEmis + ") exceed total EMIs (" + totalEmis + ").");
    } else {
      remainingCount = totalEmis - paidEmis;
      if (declaredRemaining !== null && declaredRemaining !== remainingCount) {
        warnings.push("Remaining EMI count " + declaredRemaining + " does not match total − paid (" + remainingCount + "). Using total − paid.");
      }

      if (remainingCount > 0) {
        var nextRaw = src.nextEmiDate;
        var firstRaw = firstDefined(src.firstEmiDate, src.startDate);
        var nextDate = parseISODate(nextRaw);
        var firstDate = parseISODate(firstRaw);

        if (nextRaw !== undefined && nextRaw !== null && nextRaw !== "" && !nextDate) {
          errors.push('Next EMI date "' + nextRaw + '" is not a valid YYYY-MM-DD date.');
        }
        if (firstRaw !== undefined && firstRaw !== null && firstRaw !== "" && !firstDate) {
          errors.push('First EMI date "' + firstRaw + '" is not a valid YYYY-MM-DD date.');
        }

        if (nextDate) {
          /* 2. nextEmiDate anchors the first remaining EMI; emiDay drives later months */
          var nextAnchorDay = emiDay !== null ? emiDay : nextDate.getDate();
          if (emiDay === null && nextDate.getDate() >= 28 && remainingCount > 1) {
            warnings.push("Next EMI date is at month end and no due day was supplied; later months use day " + nextDate.getDate() + ". Set emiDay from the datasheet if the original due date was 29–31.");
          }
          schedule.push({ date: toISODate(nextDate), amount: unitAmount });
          if (remainingCount > 1) {
            var rest = monthlyDatesFrom(nextDate.getFullYear(), nextDate.getMonth() + 1, nextAnchorDay, remainingCount - 1);
            rest.forEach(function (d) {
              schedule.push({ date: toISODate(d), amount: unitAmount });
            });
          }
        } else if (firstDate) {
          /* 3. firstEmiDate + paid offset; emiDay drives the generated months */
          var firstAnchorDay = emiDay !== null ? emiDay : firstDate.getDate();
          var dates = monthlyDatesFrom(firstDate.getFullYear(), firstDate.getMonth() + paidEmis, firstAnchorDay, remainingCount);
          schedule = dates.map(function (d) {
            return { date: toISODate(d), amount: unitAmount };
          });
        } else {
          errors.push("Cannot build the remaining schedule: supply nextEmiDate, firstEmiDate, or remainingSchedule.");
        }
      }
    }

    var remainingEmis = schedule.length;
    var outstandingEmiAmount = schedule.reduce(function (sum, item) {
      return sum + item.amount;
    }, 0);
    var nextDueDate = schedule.length > 0 ? schedule[0].date : null;
    var lastDueDate = schedule.length > 0 ? schedule[schedule.length - 1].date : null;
    var nextEmiAmount = schedule.length > 0 ? schedule[0].amount : emiAmount;

    /*
     * Summary figures (used by the Total screen).
     * Paid EMIs are valued at the regular EMI amount; remaining EMIs are valued
     * from the actual remaining schedule (which may contain custom amounts).
     * These are EMI payments only — never outstanding principal.
     */
    var paidCount = paidEmis !== null ? paidEmis : totalEmis !== null ? Math.max(totalEmis - remainingEmis, 0) : 0;
    var totalCount = paidCount + remainingEmis;
    var paidEmiAmount = paidCount * unitAmount;
    var totalEmiAmount = paidEmiAmount + outstandingEmiAmount;

    var status;
    if (errors.length > 0) status = "invalid";
    else if (remainingEmis > 0) status = "active";
    else status = "completed";

    var daysUntilNext = null;
    if (nextDueDate) {
      daysUntilNext = dayDiff(todayStart, parseISODate(nextDueDate));
    }

    return {
      id: id,
      bank: bank,
      loanName: loanName,
      emiAmount: emiAmount,
      nextEmiAmount: nextEmiAmount,
      totalEmis: totalEmis,
      paidEmis: paidEmis,
      remainingEmis: remainingEmis,
      emiDay: emiDay,
      frequency: frequency,
      outstandingPrincipal: outstandingPrincipal,
      schedule: schedule,
      remainingCount: remainingEmis,
      outstandingEmiAmount: outstandingEmiAmount,
      paidCount: paidCount,
      totalCount: totalCount,
      paidEmiAmount: paidEmiAmount,
      totalEmiAmount: totalEmiAmount,
      nextDueDate: nextDueDate,
      lastDueDate: lastDueDate,
      daysUntilNext: daysUntilNext,
      status: status,
      errors: errors,
      warnings: warnings
    };
  }

  /** Ascending next due date; same date → higher EMI amount first. */
  function compareLoans(a, b) {
    if (a.nextDueDate < b.nextDueDate) return -1;
    if (a.nextDueDate > b.nextDueDate) return 1;
    return b.nextEmiAmount - a.nextEmiAmount;
  }

  function buildPortfolio(rawLoans, today) {
    var now = startOfDay(today instanceof Date && !isNaN(today) ? today : new Date());
    var list = Array.isArray(rawLoans) ? rawLoans : [];

    var loans = list.map(function (raw, i) {
      return normalizeLoan(raw, i, now);
    });

    var active = loans
      .filter(function (loan) {
        return loan.status === "active";
      })
      .sort(compareLoans);

    var completed = loans.filter(function (loan) {
      return loan.status === "completed";
    });

    var invalid = loans.filter(function (loan) {
      return loan.status === "invalid";
    });

    /* Valid loans = active + fully paid. Summary screens cover every loaded loan. */
    var valid = active.concat(completed);

    var totals = {
      activeLoans: active.length,
      completedLoans: completed.length,
      invalidLoans: invalid.length,
      remainingEmis: active.reduce(function (sum, loan) {
        return sum + loan.remainingCount;
      }, 0),
      outstandingEmiAmount: active.reduce(function (sum, loan) {
        return sum + loan.outstandingEmiAmount;
      }, 0),
      nextDueDate: active.length > 0 ? active[0].nextDueDate : null,
      totalEmisCount: valid.reduce(function (sum, loan) {
        return sum + loan.totalCount;
      }, 0),
      paidEmisCount: valid.reduce(function (sum, loan) {
        return sum + loan.paidCount;
      }, 0),
      remainingEmisCount: valid.reduce(function (sum, loan) {
        return sum + loan.remainingCount;
      }, 0),
      totalEmiAmount: valid.reduce(function (sum, loan) {
        return sum + loan.totalEmiAmount;
      }, 0),
      paidEmiAmount: valid.reduce(function (sum, loan) {
        return sum + loan.paidEmiAmount;
      }, 0),
      remainingEmiAmount: valid.reduce(function (sum, loan) {
        return sum + loan.outstandingEmiAmount;
      }, 0)
    };

    return {
      asOf: toISODate(now),
      loans: loans,
      active: active,
      completed: completed,
      invalid: invalid,
      summaryLoans: valid,
      totals: totals
    };
  }

  return {
    parseISODate: parseISODate,
    toISODate: toISODate,
    daysInMonth: daysInMonth,
    isLeapYear: isLeapYear,
    dayDiff: dayDiff,
    parseAmount: parseAmount,
    nextOccurrenceISO: nextOccurrenceISO,
    countDueDatesPassed: countDueDatesPassed,
    applyEmiProgression: applyEmiProgression,
    baselineDiscrepancies: baselineDiscrepancies,
    compareLoans: compareLoans,
    buildPortfolio: buildPortfolio
  };
});
