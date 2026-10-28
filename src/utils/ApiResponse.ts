class ApiResponse<T = unknown> {
    public statusCode: number;
    public data: T;
    public message: string;
    public success: boolean;

    constructor(stc: number, d:T, m:string) {
        this.statusCode = stc;
        this.data = d;
        this.message = m;
        this.success = stc < 400;
    }
}


export default ApiResponse;