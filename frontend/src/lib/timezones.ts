export const TIMEZONES = [
    { value: 'UTC', label: 'UTC (GMT+0:00)', offset: 0 },
    { value: 'GMT', label: 'GMT (Greenwich Mean Time)', offset: 0 },

    // Americas
    { value: 'America/New_York', label: 'EST - Eastern Time (GMT-5:00)', offset: -5 },
    { value: 'America/Chicago', label: 'CST - Central Time (GMT-6:00)', offset: -6 },
    { value: 'America/Denver', label: 'MST - Mountain Time (GMT-7:00)', offset: -7 },
    { value: 'America/Los_Angeles', label: 'PST - Pacific Time (GMT-8:00)', offset: -8 },
    { value: 'America/Anchorage', label: 'AKST - Alaska Time (GMT-9:00)', offset: -9 },
    { value: 'Pacific/Honolulu', label: 'HST - Hawaii Time (GMT-10:00)', offset: -10 },
    { value: 'America/Toronto', label: 'Canada/Toronto (GMT-5:00)', offset: -5 },
    { value: 'America/Mexico_City', label: 'Mexico City (GMT-6:00)', offset: -6 },
    { value: 'America/Sao_Paulo', label: 'Brazil/São Paulo (GMT-3:00)', offset: -3 },
    { value: 'America/Buenos_Aires', label: 'Argentina (GMT-3:00)', offset: -3 },

    // Europe
    { value: 'Europe/London', label: 'UK/London (GMT+0:00)', offset: 0 },
    { value: 'Europe/Paris', label: 'CET - Central European Time (GMT+1:00)', offset: 1 },
    { value: 'Europe/Berlin', label: 'Germany/Berlin (GMT+1:00)', offset: 1 },
    { value: 'Europe/Rome', label: 'Italy/Rome (GMT+1:00)', offset: 1 },
    { value: 'Europe/Madrid', label: 'Spain/Madrid (GMT+1:00)', offset: 1 },
    { value: 'Europe/Amsterdam', label: 'Netherlands (GMT+1:00)', offset: 1 },
    { value: 'Europe/Brussels', label: 'Belgium (GMT+1:00)', offset: 1 },
    { value: 'Europe/Vienna', label: 'Austria (GMT+1:00)', offset: 1 },
    { value: 'Europe/Zurich', label: 'Switzerland (GMT+1:00)', offset: 1 },
    { value: 'Europe/Stockholm', label: 'Sweden (GMT+1:00)', offset: 1 },
    { value: 'Europe/Athens', label: 'EET - Eastern European Time (GMT+2:00)', offset: 2 },
    { value: 'Europe/Istanbul', label: 'Turkey (GMT+3:00)', offset: 3 },
    { value: 'Europe/Moscow', label: 'MSK - Moscow Time (GMT+3:00)', offset: 3 },

    // Middle East
    { value: 'Asia/Dubai', label: 'UAE/Dubai (GMT+4:00)', offset: 4 },
    { value: 'Asia/Riyadh', label: 'Saudi Arabia (GMT+3:00)', offset: 3 },
    { value: 'Asia/Qatar', label: 'Qatar (GMT+3:00)', offset: 3 },
    { value: 'Asia/Kuwait', label: 'Kuwait (GMT+3:00)', offset: 3 },
    { value: 'Asia/Bahrain', label: 'Bahrain (GMT+3:00)', offset: 3 },
    { value: 'Asia/Tehran', label: 'Iran (GMT+3:30)', offset: 3.5 },
    { value: 'Asia/Jerusalem', label: 'Israel (GMT+2:00)', offset: 2 },

    // Asia
    { value: 'Asia/Karachi', label: 'PKT - Pakistan Time (GMT+5:00)', offset: 5 },
    { value: 'Asia/Kolkata', label: 'IST - India Time (GMT+5:30)', offset: 5.5 },
    { value: 'Asia/Dhaka', label: 'Bangladesh (GMT+6:00)', offset: 6 },
    { value: 'Asia/Bangkok', label: 'ICT - Indochina Time (GMT+7:00)', offset: 7 },
    { value: 'Asia/Singapore', label: 'SGT - Singapore Time (GMT+8:00)', offset: 8 },
    { value: 'Asia/Hong_Kong', label: 'HKT - Hong Kong Time (GMT+8:00)', offset: 8 },
    { value: 'Asia/Shanghai', label: 'CST - China Time (GMT+8:00)', offset: 8 },
    { value: 'Asia/Taipei', label: 'Taiwan (GMT+8:00)', offset: 8 },
    { value: 'Asia/Manila', label: 'Philippines (GMT+8:00)', offset: 8 },
    { value: 'Asia/Tokyo', label: 'JST - Japan Time (GMT+9:00)', offset: 9 },
    { value: 'Asia/Seoul', label: 'KST - Korea Time (GMT+9:00)', offset: 9 },

    // Australia & Pacific
    { value: 'Australia/Perth', label: 'AWST - Western Australia (GMT+8:00)', offset: 8 },
    { value: 'Australia/Adelaide', label: 'ACST - South Australia (GMT+9:30)', offset: 9.5 },
    { value: 'Australia/Sydney', label: 'AEST - Eastern Australia (GMT+10:00)', offset: 10 },
    { value: 'Australia/Brisbane', label: 'AEST - Queensland (GMT+10:00)', offset: 10 },
    { value: 'Australia/Melbourne', label: 'AEST - Victoria (GMT+10:00)', offset: 10 },
    { value: 'Pacific/Auckland', label: 'NZST - New Zealand (GMT+12:00)', offset: 12 },
    { value: 'Pacific/Fiji', label: 'Fiji (GMT+12:00)', offset: 12 },

    // Africa
    { value: 'Africa/Cairo', label: 'Egypt (GMT+2:00)', offset: 2 },
    { value: 'Africa/Johannesburg', label: 'South Africa (GMT+2:00)', offset: 2 },
    { value: 'Africa/Lagos', label: 'WAT - West Africa Time (GMT+1:00)', offset: 1 },
    { value: 'Africa/Nairobi', label: 'EAT - East Africa Time (GMT+3:00)', offset: 3 },
];

export const getTimezoneByValue = (value: string) => {
    return TIMEZONES.find(tz => tz.value === value) || TIMEZONES[0];
};

export const formatTimezoneOffset = (offset: number): string => {
    const sign = offset >= 0 ? '+' : '-';
    const absOffset = Math.abs(offset);
    const hours = Math.floor(absOffset);
    const minutes = Math.round((absOffset - hours) * 60);
    return `GMT${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

export const getCurrentTimezone = (): string => {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
};

export const convertTimeToTimezone = (date: Date, timezone: string): string => {
    return new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        dateStyle: 'medium',
        timeStyle: 'short'
    }).format(date);
};
