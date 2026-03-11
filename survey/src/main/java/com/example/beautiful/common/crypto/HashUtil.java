package com.example.beautiful.common.crypto;

import org.bouncycastle.crypto.digests.SM3Digest;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.bouncycastle.util.encoders.Hex;

import java.security.Security;

public class HashUtil {
    static {
        Security.addProvider(new BouncyCastleProvider());
    }
    public static byte[] sm3(byte[] srcData){
        SM3Digest sm3Digest=new SM3Digest();
        sm3Digest.update(srcData,0,srcData.length);
        byte[] hash=new byte[sm3Digest.getDigestSize()];
        sm3Digest.doFinal(hash,0);
        return hash;
    }


    public static String sm3Hex(byte[] srcData) {
        byte[] hash = sm3(srcData);
        String hexString = Hex.toHexString(hash);
        return hexString;
    }
    public static void main(String[] args) {
        String sm3HexValue=HashUtil.sm3Hex("114514".getBytes());
        System.out.println(sm3HexValue);
    }
}
