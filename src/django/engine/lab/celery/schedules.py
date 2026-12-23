"""Stand-in for celery.schedules. It only remembers what you asked for."""


class crontab:
    def __init__(self, minute="*", hour="*", day_of_week="*", day_of_month="*", month_of_year="*"):
        self.minute, self.hour = str(minute), str(hour)
        self.day_of_week, self.day_of_month, self.month_of_year = str(day_of_week), str(day_of_month), str(month_of_year)

    def __repr__(self):
        return f"<crontab: {self.minute} {self.hour} {self.day_of_month} {self.month_of_year} {self.day_of_week}>"
