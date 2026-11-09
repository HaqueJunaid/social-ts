import { Response } from "express"

export const setRefreshCookie = async (res: Response, refreshToken: string) => {
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
        maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
    });

    console.log("Refresh Cookie is setted");
}

export const setAccessCookie = async (res: Response, accessToken: string) => {
    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
        maxAge: 1000 * 60 * 15 // 15 Minutes
    });

    console.log("Accss Cookie is setted");
}