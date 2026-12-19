// ENTER YOUR SUPABASE PROJECT DETAILS
const SUPABASE_URL = "https://bktjkdjwtpywqtmzzqmd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tKTyffZmryJD4M8cqzIMiQ_0sAD90c_";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

let isSignup = false;

const form = document.getElementById("authForm");
const heading = document.getElementById("heading");
const subtitle = document.getElementById("subtitle");
const submitBtn = document.getElementById("submitBtn");
const switchBtn = document.getElementById("switchBtn");
const switchText = document.getElementById("switchText");
const message = document.getElementById("message");

function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#39d98a" : "#ff7777";
}

// CHECK EXISTING SESSION
async function checkSession() {
    const { data } = await supabaseClient.auth.getSession();

    if (data.session) {
        window.location.href = "index.html";
    }
}

checkSession();

// LOGIN / SIGNUP
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    submitBtn.disabled = true;
    submitBtn.textContent = "Please wait...";

    let result;

   if (isSignup) {
    const fullName = document.getElementById("fullName").value.trim();

    if (!fullName) {
        showMessage("Please enter your name.");
        return;
    }

    result = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: fullName
            },
            emailRedirectTo: "https://anujiths2007-coder.github.io/EarnCircle/"
        }
    });

} else {
    result = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });
}

    submitBtn.disabled = false;
    submitBtn.textContent = isSignup ? "Create Account" : "Login";

    if (result.error) {
        showMessage(result.error.message);
        return;
    }

    if (isSignup && !result.data.session) {
        showMessage(
            "Account created! Check your email to confirm your account.",
            true
        );
        return;
    }

    showMessage("Success! Redirecting...", true);

    window.location.href = "index.html";
});

// SWITCH LOGIN / SIGNUP
switchBtn.addEventListener("click", (e) => {
    e.preventDefault();

    isSignup = !isSignup;

    heading.textContent = isSignup ? "Create Account" : "Welcome Back";

    subtitle.textContent = isSignup
        ? "Start your journey with EarnCircle."
        : "Login to continue your growth journey.";

    submitBtn.textContent = isSignup ? "Create Account" : "Login";

    switchText.textContent = isSignup
        ? "Already have an account?"
        : "Don't have an account?";

    switchBtn.textContent = isSignup ? "Login" : "Create Account";

    message.textContent = "";
});

// GOOGLE LOGIN
document.getElementById("googleBtn").addEventListener("click", async () => {

    const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: window.location.origin + "/index.html"
        }
    });

    if (error) {
        showMessage(error.message);
    }
});

// FORGOT PASSWORD
document.getElementById("forgotBtn").addEventListener("click", async () => {

    const email = document.getElementById("email").value.trim();

    if (!email) {
        showMessage("Enter your email address first.");
        return;
    }

    const { error } = await supabaseClient.auth.resetPasswordForEmail(
        email,
        {
            redirectTo: window.location.origin + "/login.html"
        }
    );

    if (error) {
        showMessage(error.message);
    } else {
        showMessage("Password reset email sent!", true);
    }
});