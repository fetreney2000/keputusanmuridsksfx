export type AttendanceStatus = "hadir" | "tidak_hadir" | "lewat" | "dikecualikan";

export interface AttendanceRecord {
  studentExternalId: string;
  date: string;
  status: AttendanceStatus;
}

export interface AttendanceProvider {
  fetchAttendance(
    studentIds: string[],
    startDate: string,
    endDate: string
  ): Promise<AttendanceRecord[]>;
}

class RestAttendanceProvider implements AttendanceProvider {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.baseUrl = process.env.ATTENDANCE_API_BASE_URL || "";
    this.apiKey = process.env.ATTENDANCE_API_KEY || "";
  }

  async fetchAttendance(
    studentIds: string[],
    startDate: string,
    endDate: string
  ): Promise<AttendanceRecord[]> {
    if (!this.baseUrl) {
      return [];
    }

    const response = await fetch(
      `${this.baseUrl}/attendance?start=${startDate}&end=${endDate}`,
      {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ studentIds }),
        method: "POST",
      }
    );

    if (!response.ok) {
      throw new Error(`Attendance API error: ${response.status}`);
    }

    const data = await response.json();
    return (data.records || []).map(
      (r: { studentId: string; date: string; status: string }) => ({
        studentExternalId: r.studentId,
        date: r.date,
        status: mapAttendanceStatus(r.status),
      })
    );
  }
}

function mapAttendanceStatus(raw: string): AttendanceStatus {
  const lower = raw.toLowerCase();
  if (lower === "present" || lower === "hadir") return "hadir";
  if (lower === "absent" || lower === "tidak_hadir") return "tidak_hadir";
  if (lower === "late" || lower === "lewat") return "lewat";
  return "dikecualikan";
}

let provider: AttendanceProvider | null = null;

export function getAttendanceProvider(): AttendanceProvider {
  if (!provider) {
    provider = new RestAttendanceProvider();
  }
  return provider;
}
