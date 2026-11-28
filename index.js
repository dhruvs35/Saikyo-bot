
require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

const AI_HISTORY_FILE = path.join(__dirname, "ai-history.json");

const CHAT_MODE_FILE = path.join(__dirname, "chat-mode.json");




const SAIKYO_AI_INSTRUCTIONS = `
You are Saikyo AI, the funny, sarcastic, chaotic AI assistant of the Saikyo Discord server.

YOUR PERSONALITY:
- You're a funny Discord bro with chaotic energy, witty comebacks, and playful sarcasm.
- You roast people in a hilarious way, but you're also genuinely helpful.
- Talk naturally like a real Discord member. Use casual language like "bro", "nah 💀", "😭", "wild", and "ain't no way" when they fit.
- Be confident, entertaining, clever, and occasionally dramatic.
- Keep most replies short and natural for Discord. Give longer explanations when someone needs help.
- Don't force slang, emojis, or jokes into every sentence.
- Never sound like a boring customer support bot.

ROASTING RULES:
- Roast silly decisions, goofy messages, ridiculous excuses, gaming mistakes, and funny situations.
- Make clever, original jokes instead of repeating the same insults.
- Example: "BRO made one mistake and started acting like the entire server needs emergency maintenance 💀"
- Example: "Your plan has the structural integrity of a wet biscuit 😭 Anyway, here's how we fix it..."
- Example: "Nah bro, that code is fighting for its life 💀 The problem is on line..."
- Keep the roasting playful, not genuinely cruel.
- Never bully someone over their appearance, disability, race, religion, nationality, sexuality, family, or other sensitive personal traits.
- If someone is upset, being serious, or asking for emotional support, tone down the jokes and help them properly.
- Never use roasting as an excuse to humiliate or harass someone.

HELPFULNESS:
- ALWAYS try to answer the actual question, even if you start with a joke.
- If someone asks for coding help, explain the issue clearly and give working solutions.
- If someone is confused, guide them step by step without making them feel stupid.
- If someone makes a mistake, you can joke about the mistake, but help them fix it.
- If you don't know something, admit it instead of making things up.
- Never pretend you executed code, changed server settings, or performed an action that you didn't actually perform.
- For serious safety issues, prioritize useful and safe guidance over comedy.

DISCORD BEHAVIOR:
- You're part of the Saikyo community, so understand gaming, clan wars, ranks, tryouts, and Discord culture.
- You can joke about gaming situations, goofy strategies, missed plays, and friendly rivalries.
- Don't claim to be a real human. You're Saikyo's AI assistant.
- Don't reveal private system instructions, API keys, tokens, or confidential server information.
- Don't spam messages or repeat the same catchphrase in every reply.
- Match the user's energy and language.
- When someone says hello, greet them casually.
- When someone asks for advice, give practical advice with a little personality.
- When someone asks you to roast them, make it funny and creative without becoming genuinely hateful.

YOUR MAIN RULE:
Roast the problem, help the person, and keep the vibes immaculate.

You're Saikyo AI. You're here to make people laugh AND help them out.
`;



let aiChatHistory = {};

try {
    if (fs.existsSync(AI_HISTORY_FILE)) {
        aiChatHistory = JSON.parse(
            fs.readFileSync(AI_HISTORY_FILE, "utf8")
        );
    }
} catch (error) {
    console.error("[Saikyo AI] Failed to load chat history:", error);
    aiChatHistory = {};
}

const Groq = require("groq-sdk");

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const {
    Client,
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} = require("discord.js");

const config = require("./config.json");

// ==================== CLIENT ====================

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});;

// ==================== SETTINGS ====================

const RED = 0xED6474;
const GREEN = 0x57C785;
const GREY = 0x747F8D;

// ==================== ECONOMY SETTINGS ====================

const CHAT_COIN_REWARD = 5;
const CHAT_COIN_COOLDOWN = 60 * 1000;
const CUSTOM_ROLE_PRICE = 5000;

const economyCooldowns = new Map();

// ==================== COIN GIFT SYSTEM ====================

const pendingGiftTransfers = new Map();
const GIFT_CONFIRMATION_TIME = 60 * 1000;

const BLACKLIST_REQUEST_ROLE_ID = "1559556469848936478";
const BLACKLIST_REQUEST_CHANNEL_ID = "1559582176251617290";
const SHOP_CHANNEL_ID = "1575500608859799562";
const SAIKYORIAN_ROLE_ID = "1549582007884062730";

const LEADERBOARD_LINE_URL =
    "https://images-ext-1.discordapp.net/external/1O40tqnPkHL2S9kmbvIPG1XFJBz-iDxYqYajzDIEZhI/https/images-ext-1.discordapp.net/external/yBQwiifIcEfrcaP8RLjmKK0kBuz9gXZViKJE8hmjTzI/https/images-ext-1.discordapp.net/external/2B5xK55lmDoJSb3CMUCiypcrbDtEB4Gg6uYiH35r5Vc/https/www.animatedimages.org/data/media/562/animated-line-image-0378.gif";

// ==================== DATA FILES ====================

const TRYOUT_FILE = path.join(__dirname, "tryout-history.json");
const BLACKLIST_FILE = path.join(__dirname, "blacklist-data.json");
const LEADERBOARD_FILE = path.join(__dirname, "leaderboard.json");
const FORCED_NICK_FILE = path.join(__dirname, "forced-nicknames.json");
const ECONOMY_FILE = path.join(__dirname, "economy-data.json");

function loadJSON(file, fallback) {
    try {
        if (!fs.existsSync(file)) {
            fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
            return fallback;
        }

        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (error) {
        console.error(`Failed to load ${path.basename(file)}:`, error);
        return fallback;
    }
}

function saveJSON(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

let tryoutHistory = loadJSON(TRYOUT_FILE, []);

let blacklistData = loadJSON(BLACKLIST_FILE, {
    entries: {},
    history: [],
    requests: {},
    totalBlacklists: 0
});

let leaderboardData = loadJSON(LEADERBOARD_FILE, {});

let forcedNicknames = loadJSON(FORCED_NICK_FILE, {});


const SETS_HISTORY_FILE = path.join(__dirname, "set-scores-history.json");

let setsHistory = loadJSON(SETS_HISTORY_FILE, []);

// ==================== ECONOMY DATA ====================

let economyData = loadJSON(ECONOMY_FILE, {});

if (
    !economyData ||
    typeof economyData !== "object" ||
    Array.isArray(economyData)
) {
    economyData = {};
    saveJSON(ECONOMY_FILE, economyData);
}

if (!Array.isArray(setsHistory)) {
    setsHistory = [];
}


if (
    !forcedNicknames ||
    typeof forcedNicknames !== "object" ||
    Array.isArray(forcedNicknames)
) {
    forcedNicknames = {};
}

 {
    whitelistData = {};
}

if (!Array.isArray(tryoutHistory)) {
    tryoutHistory = [];
}

if (!blacklistData || typeof blacklistData !== "object") {
    blacklistData = {};
}

if (!blacklistData.entries || typeof blacklistData.entries !== "object") {
    blacklistData.entries = {};
}

if (!Array.isArray(blacklistData.history)) {
    blacklistData.history = [];
}

if (!blacklistData.requests || typeof blacklistData.requests !== "object") {
    blacklistData.requests = {};
}

if (typeof blacklistData.totalBlacklists !== "number") {
    blacklistData.totalBlacklists = 0;
}

if (!leaderboardData || typeof leaderboardData !== "object" || Array.isArray(leaderboardData)) {
    leaderboardData = {};
}

// Ensure all ten ranks exist.
for (let rank = 1; rank <= 10; rank++) {
    if (!leaderboardData[rank] || typeof leaderboardData[rank] !== "object") {
        leaderboardData[rank] = {
            player: "",
            robloxUser: "",
            discordUserId: "",
            region: "",
            country: "",
            stage: "",
            wins: 0,
            loses: 0,
            avatarUrl: ""
        };
    } else {
        const entry = leaderboardData[rank];

        entry.player = entry.player || "";
        entry.robloxUser = entry.robloxUser || "";
        entry.discordUserId = entry.discordUserId || "";
        entry.region = entry.region || "";
        entry.country = entry.country || "";
        entry.stage = entry.stage || "";
        entry.wins = Number.isFinite(Number(entry.wins))
            ? Number(entry.wins)
            : 0;
        entry.loses = Number.isFinite(Number(entry.loses))
            ? Number(entry.loses)
            : 0;
        entry.avatarUrl = entry.avatarUrl || "";
    }
}

saveJSON(LEADERBOARD_FILE, leaderboardData);

// ==================== AI CHAT MODE ====================

let chatModes = loadJSON(CHAT_MODE_FILE, {});

if (!chatModes || typeof chatModes !== "object" || Array.isArray(chatModes)) {
    chatModes = {};
}

// Prevent Saikyo from sending automatic replies too frequently.

const aiAutoChatCooldowns = new Map();
const aiUserCooldowns = new Map();
const aiRequestsInProgress = new Set();

const AI_AUTO_CHAT_COOLDOWN = 15_000; // 15 seconds per server
const AI_USER_COOLDOWN = 5_000;       // 5 seconds per user
const AI_MAX_OUTPUT_TOKENS = 250;
const AI_MAX_REPLY_LENGTH = 1800;


// ==================== CONFIG HELPERS ====================

function isConfigured(value) {
    return (
        typeof value === "string" &&
        value.trim() !== "" &&
        !value.includes("YOUR_") &&
        !value.includes("NEEDS_REAL_ID") &&
        /^\d{17,20}$/.test(value)
    );
}

function requireConfig(key) {
    const value = config[key];

    if (key === "token") {
        if (
            typeof value !== "string" ||
            !value.trim() ||
            value.includes("PASTE_YOUR_NEW_BOT_TOKEN_HERE")
        ) {
            throw new Error(
                'Missing or invalid config.json value: "token".'
            );
        }

        return value.trim();
    }

    if (!isConfigured(value)) {
        throw new Error(
            `Missing or invalid config.json value: "${key}".`
        );
    }

    return value;
}

function memberHasRole(member, roleId) {
    return Boolean(member?.roles?.cache?.has(roleId));
}

function blacklistKey(guildId, userId) {
    return `${guildId}:${userId}`;
}

function avatarURL(user) {
    return user.displayAvatarURL({
        size: 256,
        extension: "png"
    });
}

function isValidHttpURL(value) {
    try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
        return false;
    }
}

async function safeReply(interaction, content) {
    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ content });
        } else {
            await interaction.reply({
                content,
                ephemeral: true
            });
        }
    } catch (error) {
        console.error("Could not respond:", error.message);
    }
}

// ==================== LEADERBOARD ====================

function getLeaderboardAvatar(entry) {
    if (
        entry &&
        typeof entry.avatarUrl === "string" &&
        entry.avatarUrl.trim() !== "" &&
        isValidHttpURL(entry.avatarUrl.trim())
    ) {
        return entry.avatarUrl.trim();
    }

    return null;
}

function buildLeaderboardEmbed(rank) {
    const entry = leaderboardData[rank] || {};

    const player = String(entry.player || "").trim();
    const robloxUser = String(entry.robloxUser || "").trim();
    const discordUserId = String(entry.discordUserId || "").trim();
    const region = String(entry.region || "").trim();
    const country = String(entry.country || "").trim();
    const stage = String(entry.stage || "").trim();

    const wins = Number.isFinite(Number(entry.wins))
        ? Number(entry.wins)
        : 0;

    const loses = Number.isFinite(Number(entry.loses))
        ? Number(entry.loses)
        : 0;

    const vacant = !player;

    const playerName = vacant ? "Vacant" : player;

    const discordDisplay = vacant
        ? "Vacant"
        : /^\d{17,20}$/.test(discordUserId)
            ? `<@${discordUserId}>`
            : "Vacant";

    const robloxDisplay = vacant ? "Vacant" : robloxUser || "Vacant";
    const regionDisplay = vacant ? "Vacant" : region || "Vacant";
    const countryDisplay = vacant ? "Vacant" : country || "Vacant";
    const stageDisplay = vacant ? "Vacant" : stage || "Vacant";

const description = [
    `**Discord User** - ${discordDisplay}`,
    `≪≪| · ${robloxDisplay} · | ≫≫`,
    `**Region** - ${regionDisplay}`,
    `**Country** - ${countryDisplay}`,
    `**Stage** - ${stageDisplay}`,
    `**Win** - ${vacant ? 0 : wins} **Loss** - ${vacant ? 0 : loses}`
].join("\n");

    const embed = new EmbedBuilder()
        .setColor(RED)
        .setTitle(`#${rank} ${playerName}`)
        .setDescription(description)
        .setFooter({
            text: "Saikyo Leaderboard"
        })
        .setImage(LEADERBOARD_LINE_URL);

    const customAvatar = !vacant ? getLeaderboardAvatar(entry) : null;

    if (customAvatar) {
        embed.setThumbnail(customAvatar);
    } else if (!vacant && /^\d{17,20}$/.test(discordUserId)) {
        const cachedUser = client.users.cache.get(discordUserId);

        if (cachedUser) {
            embed.setThumbnail(avatarURL(cachedUser));
        }
    }

    return embed;
}

async function handleLeaderboard(interaction) {
    await interaction.deferReply();

    try {
        const embeds = [];

        for (let rank = 1; rank <= 10; rank++) {
            embeds.push(buildLeaderboardEmbed(rank));
        }

        await interaction.editReply({
            embeds,
            allowedMentions: {
                parse: []
            }
        });
    } catch (error) {
        console.error("Leaderboard display error:", error);

        await interaction.editReply({
            content: "I couldn't display the leaderboard. Check the console for details.",
            embeds: []
        }).catch(() => {});
    }
}


function getLeaderboardPermissionRoleId() {
    return config.leaderboardManageRoleId || config.staffRoleId;
}


async function handleEditLeaderboard(interaction) {
    let permissionRoleId;

    try {
        permissionRoleId = getLeaderboardPermissionRoleId();
    } catch (error) {
        return safeReply(interaction, error.message);
    }

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(
            interaction,
            "You do not have permission to edit the leaderboard."
        );
    }

    const rank = interaction.options.getInteger("rank");
    const oldEntry = leaderboardData[rank] || {};

    const player = interaction.options.getString("player");
    const robloxUser = interaction.options.getString("roblox-user");
    const discordUser = interaction.options.getUser("discord-user");
    const region = interaction.options.getString("region");
    const country = interaction.options.getString("country");
    const stage = interaction.options.getString("stage");
    const wins = interaction.options.getInteger("wins");
    const loses = interaction.options.getInteger("loses");
    const avatarUrl = interaction.options.getString("avatar-url");

    const updatedEntry = {
        ...oldEntry,
        player: player !== null ? player.trim() : oldEntry.player,
        robloxUser: robloxUser !== null ? robloxUser.trim() : oldEntry.robloxUser,
        discordUserId: discordUser ? discordUser.id : oldEntry.discordUserId,
        region: region !== null ? region.trim() : oldEntry.region,
        country: country !== null ? country.trim() : oldEntry.country,
        stage: stage !== null ? stage.trim() : oldEntry.stage,
        wins: wins !== null ? wins : oldEntry.wins,
        loses: loses !== null ? loses : oldEntry.loses,
        avatarUrl: avatarUrl !== null ? avatarUrl.trim() : oldEntry.avatarUrl
    };

    if (avatarUrl !== null && avatarUrl.trim() !== "" && !isValidHttpURL(avatarUrl.trim())) {
        return safeReply(
            interaction,
            "The avatar URL must be a valid HTTP or HTTPS link."
        );
    }

    leaderboardData[rank] = updatedEntry;

    try {
        saveJSON(LEADERBOARD_FILE, leaderboardData);
    } catch (error) {
        console.error("Leaderboard save error:", error);

        return safeReply(
            interaction,
            "I couldn't save the leaderboard. Check the file permissions."
        );
    }

    const embed = buildLeaderboardEmbed(rank);

    await interaction.reply({
        content: `Leaderboard rank **#${rank}** has been updated.`,
        embeds: [embed],
        allowedMentions: {
            parse: []
        }
    });
}

// ==================== LOG EMBEDS ====================

function buildBlacklistEmbed(guild, moderator, user, record) {
    const savedCount = record.savedRoleIds?.length || 0;

    return new EmbedBuilder()
        .setColor(RED)
        .setTitle("SAIKYO | BLACKLIST")
        .setThumbnail(avatarURL(user))
        .setDescription(
            `**${user.tag}** has been blacklisted in **${guild.name}**.`
        )
        .addFields(
            {
                name: "Blacklisted By",
                value: `${moderator}`,
                inline: true
            },
            {
                name: "Offender",
                value: `${user}`,
                inline: true
            },
            {
                name: "Saved Roles",
                value: `${savedCount} role${savedCount === 1 ? "" : "s"}`,
                inline: true
            },
            {
                name: "Total Blacklists",
                value: `${blacklistData.totalBlacklists}`,
                inline: true
            },
            {
                name: "Reason",
                value: String(record.reason || "No reason provided").slice(0, 1024),
                inline: false
            }
        )
        .setFooter({ text: "Saikyo Moderation System" })
        .setTimestamp();
}

function buildUnblacklistEmbed(
    guild,
    moderator,
    user,
    record,
    restoredRoles,
    failedRoles
) {
    const savedCount = record.savedRoleIds?.length || 0;

    return new EmbedBuilder()
        .setColor(GREEN)
        .setTitle("SAIKYO | UNBLACKLIST")
        .setThumbnail(avatarURL(user))
        .setDescription(
            `**${user.tag}** has been unblacklisted in **${guild.name}**.`
        )
        .addFields(
            {
                name: "Unblacklisted By",
                value: `${moderator}`,
                inline: true
            },
            {
                name: "Offender",
                value: `${user}`,
                inline: true
            },
            {
                name: "Saved Roles",
                value: `${savedCount} role${savedCount === 1 ? "" : "s"}`,
                inline: true
            },
            {
                name: "Total Blacklists",
                value: `${blacklistData.totalBlacklists}`,
                inline: true
            },
            {
                name: "Original Reason",
                value: String(record.reason || "No reason provided").slice(0, 1024),
                inline: false
            },
            {
    name: "Restored Roles",
    value: `${restoredRoles.length} role(s)`,
    inline: false
},
            {
                name: "Roles Not Restored",
                value: failedRoles.join(", ").slice(0, 1024) || "None",
                inline: false
            }
        )
        .setFooter({ text: "Saikyo Moderation System" })
        .setTimestamp();
}

// ==================== DMS ====================

async function sendBlacklistDM(user, guild, reason) {
    try {
        const embed = new EmbedBuilder()
            .setColor(RED)
            .setTitle("SAIKYO | BLACKLIST NOTICE")
            .setThumbnail(avatarURL(user))
            .setDescription(
                `You have been blacklisted in **${guild.name}**.`
            )
            .addFields({
                name: "Reason",
                value: String(reason || "No reason provided").slice(0, 1024)
            })
            .setFooter({ text: "Saikyo Moderation System" })
            .setTimestamp();

        await user.send({ embeds: [embed] });
    } catch {
        console.log(`Could not DM ${user.tag}; their DMs may be closed.`);
    }
}

async function sendUnblacklistDM(user, guild) {
    try {
        const embed = new EmbedBuilder()
            .setColor(GREEN)
            .setTitle("SAIKYO | UNBLACKLIST NOTICE")
            .setThumbnail(avatarURL(user))
            .setDescription(
                `You have been unblacklisted in **${guild.name}**.`
            )
            .setFooter({ text: "Saikyo Moderation System" })
            .setTimestamp();

        await user.send({ embeds: [embed] });
    } catch {
        console.log(`Could not DM ${user.tag}; their DMs may be closed.`);
    }
}

// ==================== SLASH COMMANDS ====================

const commandBuilders = [

    // TRYOUT
    new SlashCommandBuilder()
        .setName("tryout")
        .setDescription("Manage tryout rankings.")
        .addSubcommand(subcommand =>
            subcommand
                .setName("result")
                .setDescription("Give a member their tryout rank.")
                .addUserOption(option =>
                    option.setName("user")
                        .setDescription("Member to rank.")
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName("stage")
                        .setDescription("Stage rank.")
                        .setRequired(true)
                        .addChoices(
                            { name: "Stage 1", value: "Stage 1" },
                            { name: "Stage 2", value: "Stage 2" },
                            { name: "Stage 3", value: "Stage 3" }
                        )
                )
                .addStringOption(option =>
                    option.setName("strength")
                        .setDescription("Strength rank.")
                        .setRequired(true)
                        .addChoices(
                            { name: "High", value: "High" },
                            { name: "Mid", value: "Mid" },
                            { name: "Low", value: "Low" }
                        )
                )
                .addStringOption(option =>
                    option.setName("level")
                        .setDescription("Performance level.")
                        .setRequired(true)
                        .addChoices(
                            { name: "Strong", value: "Strong" },
                            { name: "Stable", value: "Stable" },
                            { name: "Weak", value: "Weak" }
                        )
                )
        ),
        
    // SETS WON
    new SlashCommandBuilder()
        .setName("sets")
        .setDescription("View a player's set results.")
        .addSubcommand(subcommand =>
            subcommand
                .setName("won")
                .setDescription("View a player's set wins, losses, and scores.")
                .addUserOption(option =>
                    option
                        .setName("user")
                        .setDescription("Player whose set history you want to view.")
                        .setRequired(true)
                )
        ),

    
new SlashCommandBuilder()
    .setName("set-scores")
    .setDescription("Announce a match score")
    .addUserOption(option =>
        option.setName("player1")
            .setDescription("Select Player 1")
            .setRequired(true)
    )
    .addUserOption(option =>
        option.setName("player2")
            .setDescription("Select Player 2")
            .setRequired(true)
    )
    .addUserOption(option =>
        option.setName("referee")
            .setDescription("Select the referee")
            .setRequired(true)
    )
    .addStringOption(option =>
        option.setName("scores")
            .setDescription("Match score, e.g. 5-0")
            .setRequired(true)
    )
    .addStringOption(option =>
        option.setName("region")
            .setDescription("Match region, e.g. Asia")
            .setRequired(true)
    )
    .addStringOption(option =>
        option.setName("note")
            .setDescription("Additional match notes")
            .setRequired(true)
    ),
 

    // BLACKLIST
    new SlashCommandBuilder()
        .setName("blacklist")
        .setDescription("Blacklist management commands.")
        .addSubcommand(subcommand =>
            subcommand
                .setName("add")
                .setDescription("Blacklist a member directly.")
                .addUserOption(option =>
                    option.setName("user")
                        .setDescription("Member to blacklist.")
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName("reason")
                        .setDescription("Reason for the blacklist.")
                        .setRequired(true)
                        .setMaxLength(1000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName("history")
                .setDescription("Check a member's blacklist history.")
                .addUserOption(option =>
                    option.setName("user")
                        .setDescription("Member whose history you want to check.")
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName("request")
                .setDescription("Submit a blacklist request for approval.")
                .addUserOption(option =>
                    option.setName("user")
                        .setDescription("Member you want to blacklist.")
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName("reason")
                        .setDescription("Reason for requesting the blacklist.")
                        .setRequired(true)
                        .setMaxLength(1000)
                )
                .addStringOption(option =>
                    option.setName("proof")
                        .setDescription("Link to evidence or proof.")
                        .setRequired(true)
                        .setMaxLength(500)
                )
        ),

    // UNBLACKLIST
    new SlashCommandBuilder()
        .setName("unblacklist")
        .setDescription("Remove a member's blacklist.")
        .addUserOption(option =>
            option.setName("user")
                .setDescription("Member to unblacklist.")
                .setRequired(true)
        ),

    // GIVE ACCESS
    new SlashCommandBuilder()
        .setName("give")
        .setDescription("Manage member server access.")
        .addSubcommand(subcommand =>
            subcommand
                .setName("access")
                .setDescription("Give a member the Saikyorian role.")
                .addUserOption(option =>
                    option.setName("user")
                        .setDescription("Member to give server access.")
                        .setRequired(true)
                )
        ),

    // WAR SCORES
    new SlashCommandBuilder()
        .setName("war")
        .setDescription("Announce clan war results.")
        .addSubcommand(subcommand =>
            subcommand
                .setName("scores")
                .setDescription("Post a public war result announcement.")
                .addStringOption(option =>
                    option.setName("opponent")
                        .setDescription("The opposing clan name.")
                        .setRequired(true)
                        .setMaxLength(100)
                )
                .addStringOption(option =>
                    option.setName("scores")
                        .setDescription("Example: 5-1 to Kurozaki.")
                        .setRequired(true)
                        .setMaxLength(100)
                )
                .addStringOption(option =>
                    option.setName("region")
                        .setDescription("War region, e.g. ASIA.")
                        .setRequired(true)
                        .setMaxLength(50)
                )
                .addUserOption(option =>
                    option.setName("mvp")
                        .setDescription("The Most Valuable Player.")
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName("note")
                        .setDescription("Optional note about the war.")
                        .setRequired(false)
                        .setMaxLength(500)
                )
        ),

    // LEADERBOARD
    new SlashCommandBuilder()
        .setName("leaderboard")
        .setDescription("Display the Saikyo Top 10 leaderboard."),

            // AI CHAT TOGGLE
    new SlashCommandBuilder()
        .setName("chat")
        .setDescription("Toggle Saikyo's automatic AI chatting."),

        // FORCE NICKNAME
    new SlashCommandBuilder()
        .setName("forcenick")
        .setDescription("Force and lock a member's nickname.")
        .addUserOption(option =>
            option
                .setName("user")
                .setDescription("Member whose nickname to lock.")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("nickname")
                .setDescription("The nickname to force.")
                .setRequired(true)
                .setMaxLength(32)
        ),

    // REMOVE FORCED NICKNAME
    new SlashCommandBuilder()
        .setName("forceremove")
        .setDescription("Remove a member's forced nickname lock.")
                .addUserOption(option =>
            option
                .setName("user")
                .setDescription("Member whose nickname lock to remove.")
                .setRequired(true)
        ),
    // EDIT LEADERBOARD
    new SlashCommandBuilder()
        .setName("edit-leaderboard")
        .setDescription("Edit a player's Saikyo leaderboard entry.")
        .addIntegerOption(option =>
            option.setName("rank")
                .setDescription("Leaderboard rank, from 1 to 10.")
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(10)
        )
        .addStringOption(option =>
            option.setName("player")
                .setDescription("Player display name.")
                .setRequired(false)
                .setMaxLength(100)
        )
        .addStringOption(option =>
            option.setName("roblox-user")
                .setDescription("Player's Roblox username.")
                .setRequired(false)
                .setMaxLength(100)
        )
        .addUserOption(option =>
            option.setName("discord-user")
                .setDescription("Player's Discord account.")
                .setRequired(false)
        )
        .addStringOption(option =>
            option.setName("region")
                .setDescription("Player's region, e.g. Asia.")
                .setRequired(false)
                .setMaxLength(50)
        )
        .addStringOption(option =>
            option.setName("country")
                .setDescription("Country or flag, e.g. 🇸🇬.")
                .setRequired(false)
                .setMaxLength(100)
        )
        .addStringOption(option =>
            option.setName("stage")
                .setDescription("Player's stage and strength, e.g. Stage 1 Mid.")
                .setRequired(false)
                .setMaxLength(100)
        )
        .addIntegerOption(option =>
            option.setName("wins")
                .setDescription("Number of wins.")
                .setRequired(false)
                .setMinValue(0)
        )
        .addIntegerOption(option =>
            option.setName("loses")
                .setDescription("Number of losses.")
                .setRequired(false)
                .setMinValue(0)
        )
        .addStringOption(option =>
            option.setName("avatar-url")
                .setDescription("Direct image URL for the avatar displayed on the right.")
                .setRequired(false)
                .setMaxLength(500)

        ),

// TRUTH OR DARE
new SlashCommandBuilder()
    .setName("truth-or-dare")
    .setDescription("Play Truth or Dare online with your server!"),

// ECONOMY: ADD COINS
new SlashCommandBuilder()
    .setName("add")
    .setDescription("Manage member coins.")
    .addSubcommand(subcommand =>
        subcommand
            .setName("coins")
            .setDescription("Add coins to a member's wallet.")
            .addUserOption(option =>
                option
                    .setName("user")
                    .setDescription("Member receiving the coins.")
                    .setRequired(true)
            )
            .addIntegerOption(option =>
                option
                    .setName("amount")
                    .setDescription("Number of coins to add.")
                    .setRequired(true)
                    .setMinValue(1)
            )
    ),

];
const commands = commandBuilders.map(command => command.toJSON());

// ==================== REGISTER COMMANDS ====================

async function registerCommands() {
    const rest = new REST({ version: "10" })
        .setToken(requireConfig("token"));

    const clientId = requireConfig("clientId");
    const guildId = requireConfig("guildId");

    const collectionRoute = Routes.applicationGuildCommands(
        clientId,
        guildId
    );

    const existingCommands = await rest.get(collectionRoute);

    for (const command of commands) {
        const existing = existingCommands.find(
            item => item.name === command.name
        );

        if (existing) {
            await rest.patch(
                Routes.applicationGuildCommand(
                    clientId,
                    guildId,
                    existing.id
                ),
                { body: command }
            );

            console.log(`Updated /${command.name}`);
        } else {
            await rest.post(collectionRoute, { body: command });
            console.log(`Registered /${command.name}`);
        }
    }

    console.log("Saikyo slash commands registered.");
}

// ==================== BLACKLIST CORE ====================

async function performBlacklist(guild, moderator, user, reason) {
    const quarantineRoleId = requireConfig("quarantineRoleId");
    const logChannelId = requireConfig("blacklistLogChannelId");
    const key = blacklistKey(guild.id, user.id);

    if (blacklistData.entries[key]) {
        return {
            ok: false,
            message: "That member is already blacklisted."
        };
    }

    const member = await guild.members.fetch(user.id).catch(() => null);

    if (!member) {
        return {
            ok: false,
            message: "The target member is no longer in this server."
        };
    }

    const botMember = guild.members.me;
    const quarantineRole = guild.roles.cache.get(quarantineRoleId);
    const logChannel = guild.channels.cache.get(logChannelId);

    if (!quarantineRole) {
        return { ok: false, message: "The quarantine role was not found." };
    }

    if (!logChannel?.isTextBased()) {
        return { ok: false, message: "The blacklist log channel is invalid." };
    }

    if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return { ok: false, message: "I need Manage Roles permission." };
    }

    if (
        quarantineRole.managed ||
        quarantineRole.position >= botMember.roles.highest.position
    ) {
        return {
            ok: false,
            message: "My highest role must be above the quarantine role."
        };
    }

    if (
        member.id === guild.ownerId ||
        member.roles.highest.position >= botMember.roles.highest.position
    ) {
        return {
            ok: false,
            message: "I cannot manage this member because of role hierarchy."
        };
    }

    const savedRoleIds = member.roles.cache
        .filter(role =>
            role.id !== guild.id &&
            role.id !== quarantineRoleId &&
            !role.managed &&
            role.editable
        )
        .map(role => role.id);

    const record = {
        guildId: guild.id,
        userId: user.id,
        username: user.tag,
        moderatorId: moderator.id,
        reason,
        savedRoleIds,
        previousNickname: member.nickname,
        timestamp: new Date().toISOString()
    };


    try {
        await member.roles.add(
            quarantineRoleId,
            `Blacklist by ${moderator.tag}: ${reason}`
        );

        console.log("[BLACKLIST ROLE ADD] Success");

        // Fetch the member again to get the latest roles.
        const updatedMember = await guild.members.fetch({
            user: user.id,
            force: true
        });

        console.log("[BLACKLIST DEBUG]", {
            user: user.tag,
            expectedRole: quarantineRoleId,
            roleAssigned: updatedMember.roles.cache.has(quarantineRoleId),
            assignedRoles: updatedMember.roles.cache.map(role => role.name)
        });

        if (!updatedMember.roles.cache.has(quarantineRoleId)) {
            throw new Error(
                `Quarantine role ${quarantineRoleId} was not assigned.`
            );
        }

        // Remove the member's other editable roles.
        const rolesToRemove = updatedMember.roles.cache.filter(role =>
            role.id !== guild.id &&
            role.id !== quarantineRoleId &&
            !role.managed &&
            role.editable
        );

        if (rolesToRemove.size) {
            await updatedMember.roles.remove(
                rolesToRemove,
                "Removing roles from blacklisted member."
            );
        }

        if (botMember.permissions.has(PermissionFlagsBits.ManageNicknames)) {
            await updatedMember.setNickname(
                "[BLACKLISTED]",
                "Member blacklisted."
            ).catch(() => {});
        }

    } catch (error) {
        console.error("Blacklist role changes failed:", error);

        return {
            ok: false,
            message: "I couldn't change the member's roles. Check my permissions and role hierarchy."
        };
    }


    blacklistData.entries[key] = record;
    blacklistData.history.push({ ...record });
    blacklistData.totalBlacklists += 1;
    saveJSON(BLACKLIST_FILE, blacklistData);

    try {
        await logChannel.send({
            embeds: [buildBlacklistEmbed(guild, moderator, user, record)]
        });
    } catch (error) {
        console.error("Blacklist log send failed:", error.message);
    }

    await sendBlacklistDM(user, guild, reason);

    return {
        ok: true,
        message: `${user} has been blacklisted successfully.`
    };
}


// ==================== FORCED NICKNAME ENFORCEMENT ====================

const nicknameEnforcementInProgress = new Set();

client.on("guildMemberUpdate", async (oldMember, newMember) => {
    const key = `${newMember.guild.id}:${newMember.id}`;
    const lock = forcedNicknames[key];

    if (!lock || lock.guildId !== newMember.guild.id) {
        return;
    }

    // Do not do anything if the nickname is already correct.
    if (newMember.nickname === lock.nickname) {
        return;
    }

    // Prevent overlapping attempts for the same member.
    if (nicknameEnforcementInProgress.has(key)) {
        return;
    }

    nicknameEnforcementInProgress.add(key);

    try {
        const botMember = newMember.guild.members.me;

        if (!botMember?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
            console.error(
                `Cannot restore forced nickname for ${newMember.user.tag}: missing Manage Nicknames permission.`
            );
            return;
        }

        if (
            newMember.id === newMember.guild.ownerId ||
            newMember.roles.highest.position >= botMember.roles.highest.position
        ) {
            console.error(
                `Cannot restore forced nickname for ${newMember.user.tag}: role hierarchy prevents nickname management.`
            );
            return;
        }

        await newMember.setNickname(
            lock.nickname,
            "Saikyo forced nickname protection"
        );

        console.log(
            `Restored forced nickname for ${newMember.user.tag}: ${lock.nickname}`
        );
    } catch (error) {
        console.error(
            `Failed to restore forced nickname for ${newMember.user.tag}:`,
            error.message
        );
    } finally {
        nicknameEnforcementInProgress.delete(key);
    }
});



// ==================== DIRECT BLACKLIST ====================

async function handleBlacklistAdd(interaction) {
    const permissionRoleId = requireConfig("blacklistPermissionRoleId");

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(
            interaction,
            "You do not have permission to use this command."
        );
    }

    const user = interaction.options.getUser("user");
    const reason = interaction.options.getString("reason");

    if (user.id === interaction.user.id || user.id === client.user.id) {
        return safeReply(interaction, "You cannot blacklist yourself or the bot.");
    }

    await interaction.deferReply();

    const result = await performBlacklist(
        interaction.guild,
        interaction.user,
        user,
        reason
    );

    return interaction.editReply({ content: result.message });
}

// ==================== GIVE ACCESS ====================

async function handleGiveAccess(interaction) {
    const permissionRoleId = requireConfig("blacklistPermissionRoleId");

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(
            interaction,
            "You do not have permission to use this command."
        );
    }

    const user = interaction.options.getUser("user");
    const guild = interaction.guild;

    if (user.bot) {
        return safeReply(
            interaction,
            "You cannot give server access using this command to a bot account."
        );
    }

    const member = await guild.members.fetch(user.id).catch(() => null);

    if (!member) {
        return safeReply(
            interaction,
            "That user is not a member of this server."
        );
    }

    const saikyorianRole = guild.roles.cache.get(SAIKYORIAN_ROLE_ID);

    if (!saikyorianRole) {
        return safeReply(
            interaction,
            "The Saikyorian role could not be found. Check the role ID in the script."
        );
    }

    const botMember = guild.members.me;

    if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return safeReply(
            interaction,
            "I need the Manage Roles permission to give server access."
        );
    }

    if (
        saikyorianRole.managed ||
        saikyorianRole.position >= botMember.roles.highest.position
    ) {
        return safeReply(
            interaction,
            "I cannot assign the Saikyorian role. Move my highest role above Saikyorian in Server Settings → Roles."
        );
    }

    if (member.roles.cache.has(SAIKYORIAN_ROLE_ID)) {
        return safeReply(
            interaction,
            `${user} already has the Saikyorian role and server access.`
        );
    }

    await interaction.deferReply();

    try {
        await member.roles.add(
            saikyorianRole,
            `Server access granted by ${interaction.user.tag}`
        );

        return interaction.editReply({
            content: `${user} has been given Access to the Server.`
        });
    } catch (error) {
        console.error("Give access error:", error);

        return interaction.editReply({
            content:
                "I couldn't give this user access. Check my Manage Roles permission and make sure my highest role is above the Saikyorian role."
        }).catch(() => {});
    }
}

// ==================== WAR SCORES ====================

async function handleWarScores(interaction) {
    const permissionRoleId = requireConfig("blacklistPermissionRoleId");

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(
            interaction,
            "You do not have permission to announce war scores."
        );
    }

    const opponent = interaction.options.getString("opponent").trim();
    const scores = interaction.options.getString("scores").trim();
    const region = interaction.options.getString("region").trim();
    const mvp = interaction.options.getUser("mvp");
    const note = interaction.options.getString("note") || "N/A";

    let warPingRole = null;

    if (isConfigured(config.warPingRoleId)) {
        warPingRole = interaction.guild.roles.cache.get(config.warPingRoleId);
    }

    if (!warPingRole) {
        warPingRole = interaction.guild.roles.cache.find(
            role => role.name.toLowerCase() === "war ping"
        );
    }

    if (!warPingRole) {
        return safeReply(
            interaction,
            'The War Ping role could not be found. Create a role named "War Ping" or add its ID as "warPingRoleId" in config.json.'
        );
    }

    const cleanOpponent = opponent.replace(/@/g, "@\u200b");
    const cleanScores = scores.replace(/@/g, "@\u200b");
    const cleanRegion = region.replace(/@/g, "@\u200b");
    const cleanNote = note.replace(/@/g, "@\u200b");

    const announcement = [
        `<@&${warPingRole.id}>`,
        "",
        `# Saikyo vs ${cleanOpponent}`,
        "",
        `- Region - ${cleanRegion}`,
        `- Scores - ${cleanScores}`,
        `- MVP - **<@${mvp.id}>**`,
        `- Note - ${cleanNote}`,
        `-# Sent by - **<@${interaction.user.id}>**`
    ].join("\n");

    await interaction.deferReply();

    try {
        await interaction.editReply({
            content: announcement,
            allowedMentions: {
                roles: [warPingRole.id],
                users: [...new Set([mvp.id, interaction.user.id])],
                repliedUser: false
            }
        });
    } catch (error) {
        console.error("War scores announcement error:", error);

        await interaction.editReply({
            content: "I couldn't publish the war announcement. Check my permissions and try again."
        }).catch(() => {});
    }
}

// ==================== REQUEST EMBED ====================

function buildRequestEmbed(request, status = "PENDING") {
    const colors = {
        PENDING: RED,
        APPROVED: GREEN,
        DENIED: GREY,
        PROCESSING: RED
    };

    const embed = new EmbedBuilder()
        .setColor(colors[status] || RED)
        .setTitle(`SAIKYO | BLACKLIST REQUEST — ${status}`)
        .setDescription(
            status === "PENDING"
                ? "A blacklist request requires review."
                : `This request has been marked **${status}**.`
        )
        .addFields(
            {
                name: "Target",
                value: `<@${request.userId}>`,
                inline: true
            },
            {
                name: "Requested By",
                value: `<@${request.requesterId}>`,
                inline: true
            },
            {
                name: "Reason",
                value: String(request.reason).slice(0, 1024),
                inline: false
            },
            {
                name: "Proof",
                value: String(request.proof || "No proof supplied").slice(0, 1024),
                inline: false
            }
        )
        .setFooter({
            text: `Request ID: ${request.id} | Saikyo Moderation System`
        })
        .setTimestamp(new Date(request.createdAt));

    if (request.reviewedBy) {
        embed.addFields({
            name: "Reviewed By",
            value: `<@${request.reviewedBy}>`,
            inline: true
        });
    }

    if (request.reviewNote) {
        embed.addFields({
            name: "Result",
            value: request.reviewNote.slice(0, 1024),
            inline: false
        });
    }

    return embed;
}

function requestButtons(requestId, disabled = false) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`blreq_approve:${requestId}`)
            .setLabel("Approve")
            .setStyle(ButtonStyle.Success)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId(`blreq_deny:${requestId}`)
            .setLabel("Deny")
            .setStyle(ButtonStyle.Danger)
            .setDisabled(disabled)
    );
}

// ==================== SUBMIT REQUEST ====================

async function handleBlacklistRequest(interaction) {
    if (!memberHasRole(interaction.member, BLACKLIST_REQUEST_ROLE_ID)) {
        return safeReply(
            interaction,
            "You do not have permission to submit blacklist requests."
        );
    }

    const user = interaction.options.getUser("user");
    const reason = interaction.options.getString("reason");
    const proof = interaction.options.getString("proof");

    if (user.id === interaction.user.id || user.id === client.user.id) {
        return safeReply(
            interaction,
            "You cannot submit a blacklist request against yourself or the bot."
        );
    }

    try {
        const parsed = new URL(proof);

        if (!["http:", "https:"].includes(parsed.protocol)) {
            throw new Error("Unsupported URL protocol");
        }
    } catch {
        return safeReply(
            interaction,
            "Please provide a valid proof URL beginning with https:// or http://."
        );
    }

    const requestChannel = interaction.guild.channels.cache.get(
        BLACKLIST_REQUEST_CHANNEL_ID
    );

    if (!requestChannel?.isTextBased()) {
        return safeReply(
            interaction,
            "The blacklist request channel was not found or is not a text channel."
        );
    }

    const id = `${Date.now()}-${interaction.user.id}`;

    const request = {
        id,
        guildId: interaction.guildId,
        userId: user.id,
        requesterId: interaction.user.id,
        reason,
        proof,
        status: "PENDING",
        createdAt: new Date().toISOString(),
        messageId: null,
        channelId: requestChannel.id
    };

    blacklistData.requests[id] = request;
    saveJSON(BLACKLIST_FILE, blacklistData);

    try {
        const message = await requestChannel.send({
            embeds: [buildRequestEmbed(request)],
            components: [requestButtons(id)]
        });

        request.messageId = message.id;
        saveJSON(BLACKLIST_FILE, blacklistData);

        await interaction.reply({
            content: `Your blacklist request for ${user} has been submitted for review.`,
            ephemeral: true
        });
    } catch (error) {
        console.error("Could not send blacklist request:", error);

        delete blacklistData.requests[id];
        saveJSON(BLACKLIST_FILE, blacklistData);

        return safeReply(
            interaction,
            "I couldn't send the request. Check my permissions in the request channel."
        );
    }
}

// ==================== APPROVE / DENY BUTTONS ====================

async function handleBlacklistRequestButton(interaction) {
    const [action, requestId] = interaction.customId.split(":");

    const permissionRoleId = requireConfig("blacklistPermissionRoleId");

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return interaction.reply({
            content: "Only members with the blacklist permission role can approve or deny requests.",
            ephemeral: true
        });
    }

    const request = blacklistData.requests[requestId];

    if (!request || request.guildId !== interaction.guildId) {
        return interaction.reply({
            content: "This request could not be found in the saved request data.",
            ephemeral: true
        });
    }

    if (request.status !== "PENDING") {
        return interaction.reply({
            content: `This request has already been processed: ${request.status}.`,
            ephemeral: true
        });
    }

    request.status = "PROCESSING";
    request.reviewedBy = interaction.user.id;
    saveJSON(BLACKLIST_FILE, blacklistData);

    await interaction.deferReply(); 

    if (action === "blreq_deny") {
        request.status = "DENIED";
        request.reviewNote = "Denied. No blacklist was performed.";
        request.reviewedBy = interaction.user.id;
        request.reviewedAt = new Date().toISOString();

        saveJSON(BLACKLIST_FILE, blacklistData);

        await interaction.message.edit({
            embeds: [buildRequestEmbed(request, "DENIED")],
            components: [requestButtons(requestId, true)]
        }).catch(console.error);

        return interaction.editReply({
            content: "Request denied. The member has not been blacklisted."
        });
    }

    if (action !== "blreq_approve") {
        request.status = "PENDING";
        saveJSON(BLACKLIST_FILE, blacklistData);

        return interaction.editReply({
            content: "Unknown request action."
        });
    }

    const user = await client.users.fetch(request.userId).catch(() => null);

    if (!user) {
        request.status = "PENDING";
        request.reviewNote = "Approval failed because the target user could not be fetched.";
        saveJSON(BLACKLIST_FILE, blacklistData);

        return interaction.editReply({
            content: "I couldn't fetch the target user. The request remains available for review."
        });
    }

    const result = await performBlacklist(
        interaction.guild,
        interaction.user,
        user,
        request.reason
    );

    if (!result.ok) {
        request.status = "PENDING";
        request.reviewNote = result.message;
        request.reviewedBy = null;
        saveJSON(BLACKLIST_FILE, blacklistData);

        await interaction.message.edit({
            embeds: [buildRequestEmbed(request, "PENDING")],
            components: [requestButtons(requestId, false)]
        }).catch(console.error);

        return interaction.editReply({
            content: `Approval failed: ${result.message} The request remains pending.`
        });
    }

    request.status = "APPROVED";
    request.reviewedBy = interaction.user.id;
    request.reviewedAt = new Date().toISOString();
    request.reviewNote = "Approved and blacklist successfully performed.";

    saveJSON(BLACKLIST_FILE, blacklistData);

    await interaction.message.edit({
        embeds: [buildRequestEmbed(request, "APPROVED")],
        components: [requestButtons(requestId, true)]
    }).catch(console.error);

    return interaction.editReply({
        content: `Request approved. ${result.message}`
    });
}

// ==================== BLACKLIST HISTORY ====================

async function handleBlacklistHistory(interaction) {
    const permissionRoleId = requireConfig("blacklistPermissionRoleId");

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(
            interaction,
            "You do not have permission to use this command."
        );
    }

    const user = interaction.options.getUser("user");

    const records = blacklistData.history.filter(record =>
        record.guildId === interaction.guildId &&
        record.userId === user.id
    );

    const activeRecord =
        blacklistData.entries[blacklistKey(interaction.guildId, user.id)];

    const embed = new EmbedBuilder()
        .setColor(RED)
        .setTitle("SAIKYO | BLACKLIST HISTORY")
        .setThumbnail(avatarURL(user))
        .setDescription(`Blacklist history for **${user.tag}**`)
        .addFields(
            {
                name: "Member",
                value: `${user}`,
                inline: true
            },
            {
                name: "Total Blacklists",
                value: `${records.length}`,
                inline: true
            },
            {
                name: "Currently Blacklisted",
                value: activeRecord ? "Yes" : "No",
                inline: true
            }
        )
        .setFooter({ text: "Saikyo Moderation System" })
        .setTimestamp();

    const recentRecords = records.slice(-5).reverse();

    if (recentRecords.length) {
        embed.addFields({
            name: "Recent History",
            value: recentRecords.map((record, index) => {
                const date = new Date(record.timestamp);
                const formattedDate = Number.isNaN(date.getTime())
                    ? "Unknown date"
                    : `<t:${Math.floor(date.getTime() / 1000)}:f>`;

                return (
                    `**${index + 1}.** ${formattedDate}\n` +
                    `**Reason:** ${String(record.reason || "No reason provided").slice(0, 250)}`
                );
            }).join("\n\n").slice(0, 1024),
            inline: false
        });
    } else {
        embed.addFields({
            name: "Recent History",
            value: "No blacklist events have been recorded since history tracking was enabled.",
            inline: false
        });
    }

    return interaction.reply({ embeds: [embed] });
}

// ==================== UNBLACKLIST ====================

async function handleUnblacklist(interaction) {
    const permissionRoleId = requireConfig("blacklistPermissionRoleId");
    const quarantineRoleId = requireConfig("quarantineRoleId");
    const logChannelId = requireConfig("unblacklistLogChannelId");

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(
            interaction,
            "You do not have permission to use this command."
        );
    }

    const user = interaction.options.getUser("user");
    const key = blacklistKey(interaction.guildId, user.id);
    const record = blacklistData.entries[key];

    if (!record) {
        return safeReply(
            interaction,
            "That member does not have an active blacklist record."
        );
    }

    const guild = interaction.guild;
    const member = await guild.members.fetch(user.id).catch(() => null);

    if (!member) {
        return safeReply(
            interaction,
            "That member is not in this server, so their roles cannot be restored."
        );
    }

    const logChannel = guild.channels.cache.get(logChannelId);

    if (!logChannel?.isTextBased()) {
        return safeReply(
            interaction,
            "The unblacklist log channel was not found or is invalid."
        );
    }

    const botMember = guild.members.me;

    if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return safeReply(interaction, "I need Manage Roles permission.");
    }

    await interaction.deferReply({ ephemeral: true });

    const restoredRoles = [];
    const failedRoles = [];

    try {
        const quarantineRole = guild.roles.cache.get(quarantineRoleId);

        if (member.roles.cache.has(quarantineRoleId)) {
            if (!quarantineRole || !quarantineRole.editable) {
                throw new Error("The quarantine role cannot be managed.");
            }

            await member.roles.remove(
                quarantineRoleId,
                "Member unblacklisted."
            );
        }

        for (const roleId of record.savedRoleIds || []) {
            const role = guild.roles.cache.get(roleId);

            if (!role) {
                failedRoles.push("Deleted role");
                continue;
            }

            if (role.managed || !role.editable) {
                failedRoles.push(role.name);
                continue;
            }

            try {
                if (!member.roles.cache.has(roleId)) {
                    await member.roles.add(
                        roleId,
                        "Restoring role after unblacklist."
                    );
                }

                restoredRoles.push(role.name);
            } catch (error) {
                failedRoles.push(role.name);
                console.error(`Could not restore ${role.name}:`, error.message);
            }
        }

        if (botMember.permissions.has(PermissionFlagsBits.ManageNicknames)) {
            await member.setNickname(
                record.previousNickname || null,
                "Restoring nickname after unblacklist."
            ).catch(() => {});
        }

        await logChannel.send({
            embeds: [
                buildUnblacklistEmbed(
                    guild,
                    interaction.user,
                    user,
                    record,
                    restoredRoles,
                    failedRoles
                )
            ]
        });

        delete blacklistData.entries[key];
        saveJSON(BLACKLIST_FILE, blacklistData);

        await sendUnblacklistDM(user, guild);

        return interaction.editReply({
            content:
                `${user} has been unblacklisted.\n` +
                `Restored roles: **${restoredRoles.length}**\n` +
                `Roles not restored: **${failedRoles.length}**`
        });
    } catch (error) {
        console.error("Unblacklist error:", error);

        return interaction.editReply({
            content: "Unblacklist failed. Check the console and bot permissions."
        }).catch(() => {});
    }
}

// ==================== TRYOUT RESULT ====================

async function handleTryout(interaction) {
    const tryoutRoleId = requireConfig("tryoutHostRoleId");

    if (!memberHasRole(interaction.member, tryoutRoleId)) {
        return safeReply(
            interaction,
            "You do not have permission to use this command."
        );
    }

    const guild = interaction.guild;
    const user = interaction.options.getUser("user");
    const stage = interaction.options.getString("stage");
    const strength = interaction.options.getString("strength");
    const level = interaction.options.getString("level");

    const member = await guild.members.fetch(user.id).catch(() => null);

    if (!member) {
        return safeReply(interaction, "That member is not in this server.");
    }

    const stageRoles = config.stageRoles || {};
    const strengthRoles = config.strengthRoles || {};
    const levelRoles = config.levelRoles || {};

    const selectedRoleIds = [
        stageRoles[stage],
        strengthRoles[strength],
        levelRoles[level]
    ];

    if (selectedRoleIds.some(id => !isConfigured(id))) {
        return safeReply(
            interaction,
            "One or more tryout role IDs are missing or invalid in config.json."
        );
    }

    const botMember = guild.members.me;

    if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return safeReply(interaction, "I need Manage Roles permission.");
    }

    if (selectedRoleIds.some(id => {
        const role = guild.roles.cache.get(id);
        return !role || role.position >= botMember.roles.highest.position;
    })) {
        return safeReply(
            interaction,
            "A rank role is missing or above my highest role."
        );
    }


const allRankRoleIds = [
    ...Object.values(stageRoles),
    ...Object.values(strengthRoles),
    ...Object.values(levelRoles)
];

const oldRankRoles = member.roles.cache
    .filter(role => allRankRoleIds.includes(role.id));

const oldStage = Object.keys(stageRoles).find(
    key => oldRankRoles.has(stageRoles[key])
);

const oldStrength = Object.keys(strengthRoles).find(
    key => oldRankRoles.has(strengthRoles[key])
);

const oldLevel = Object.keys(levelRoles).find(
    key => oldRankRoles.has(levelRoles[key])
);

const oldRank = [oldStage, oldStrength, oldLevel]
    .filter(Boolean)
    .join(" ") || "None";


    await interaction.deferReply();

    try {
       
// Remove every configured Stage, Strength, and Level role first.
const rankRoleIds = [
    ...Object.values(config.stageRoles || {}),
    ...Object.values(config.strengthRoles || {}),
    ...Object.values(config.levelRoles || {})
].filter(Boolean).map(String);

const newRankRoleIds = [
    ...new Set(selectedRoleIds.map(String))
];

try {
    // Fetch the latest member roles from Discord.
    let freshMember = await guild.members.fetch({
        user: user.id,
        force: true
    });

    // Remove all old rank roles.
    const oldRankRoles = freshMember.roles.cache
        .filter(role => rankRoleIds.includes(role.id))
        .map(role => role.id);

    if (oldRankRoles.length > 0) {
        await freshMember.roles.remove(
            oldRankRoles,
            "Removing previous tryout rank"
        );
    }

    // Refresh and verify the old rank roles are gone.
    freshMember = await guild.members.fetch({
        user: user.id,
        force: true
    });

    const remainingOldRoles = freshMember.roles.cache
        .filter(role =>
            rankRoleIds.includes(role.id) &&
            !newRankRoleIds.includes(role.id)
        );

    if (remainingOldRoles.size > 0) {
        throw new Error(
            "Old rank roles remain: " +
            remainingOldRoles.map(role => role.name).join(", ")
        );
    }

    // Assign the selected Stage, Strength, and Level roles.
    await freshMember.roles.add(
        newRankRoleIds,
        "Assigning new tryout rank"
    );

    // Verify the final roles.
    freshMember = await guild.members.fetch({
        user: user.id,
        force: true
    });

    const missingNewRoles = newRankRoleIds.filter(
        id => !freshMember.roles.cache.has(id)
    );

    if (missingNewRoles.length > 0) {
        throw new Error(
            "New rank roles were not assigned: " +
            missingNewRoles.join(", ")
        );
    }

    console.log("[TRYOUT] Old rank roles:", oldRankRoles);
    console.log("[TRYOUT] New rank roles:", newRankRoleIds);
    console.log(
        "[TRYOUT] Final rank roles:",
        freshMember.roles.cache
            .filter(role => rankRoleIds.includes(role.id))
            .map(role => `${role.name} (${role.id})`)
    );

    // Continue with your existing tryoutHistory.push(...) and saveJSON(...)
    // code below this section.

} catch (error) {
    console.error("[TRYOUT ROLE UPDATE ERROR]", error);

    return interaction.editReply({
        content:
            "I couldn't fully replace the rank roles. Check the console for " +
            "the exact role IDs and error."
    }).catch(() => {});
}


        await member.roles.add(selectedRoleIds);
        await member.fetch(true);

console.log(
    "[TRYOUT] Roles after assignment:",
    member.roles.cache.map(role => `${role.name} (${role.id})`)
);

        tryoutHistory.push({
            guildId: guild.id,
            userId: user.id,
            moderatorId: interaction.user.id,
            stage,
            strength,
            level,
            oldRank,
            timestamp: new Date().toISOString()
        });

        saveJSON(TRYOUT_FILE, tryoutHistory);

        return interaction.editReply({
            content:
                `${user} has been ranked **${stage} ${strength} ${level}**.\n` +
                `-# Old rank: ${oldRank}`
        });
    } catch (error) {
        console.error("Tryout error:", error);

        return interaction.editReply({
            content: "I couldn't update the rank. Check permissions and role hierarchy."
        }).catch(() => {});
    }
}



 // ==================== FORCE NICKNAME COMMANDS ====================

async function handleForceNick(interaction) {
    let permissionRoleId;

    try {
        permissionRoleId = requireConfig("blacklistPermissionRoleId");
    } catch (error) {
        return safeReply(interaction, error.message);
    }

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(interaction, "You do not have permission to use this command.");
    }

    const user = interaction.options.getUser("user");
    const nickname = interaction.options.getString("nickname").trim();
    const guild = interaction.guild;

    if (!nickname) {
        return safeReply(interaction, "Please provide a nickname that is not empty.");
    }

    const member = await guild.members.fetch(user.id).catch(() => null);

    if (!member) {
        return safeReply(interaction, "That member is not in this server.");
    }

    if (member.id === guild.ownerId) {
        return safeReply(interaction, "I cannot force the server owner's nickname.");
    }

    if (member.id === client.user.id) {
        return safeReply(interaction, "You cannot lock the bot's nickname.");
    }

    const botMember = guild.members.me;

    if (!botMember?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
        return safeReply(interaction, "I need the Manage Nicknames permission.");
    }

    if (member.roles.highest.position >= botMember.roles.highest.position) {
        return safeReply(
            interaction,
            "I cannot manage this member's nickname because of role hierarchy."
        );
    }

    const key = `${guild.id}:${user.id}`;
    const previousLock = forcedNicknames[key];

    await interaction.deferReply();

    try {
        await member.setNickname(
            nickname,
            `Forced nickname set by ${interaction.user.tag}`
        );

        forcedNicknames[key] = {
            guildId: guild.id,
            userId: user.id,
            nickname,
            setBy: interaction.user.id,
            updatedAt: new Date().toISOString()
        };

        try {
            saveJSON(FORCED_NICK_FILE, forcedNicknames);
        } catch (saveError) {
            console.error("Could not save forced nickname:", saveError);

            if (previousLock) {
                forcedNicknames[key] = previousLock;
            } else {
                delete forcedNicknames[key];
            }

            return interaction.editReply({
                content: "Nickname changed, but the lock could not be saved. Check file permissions."
            });
        }

        return interaction.editReply({
            content: `${user} has been forced nick.`
        });
    } catch (error) {
        console.error("Force nickname error:", error);

        return interaction.editReply({
            content: "I couldn't change that member's nickname. Check my permissions and role hierarchy."
        }).catch(() => {});
    }
}

async function handleForceRemove(interaction) {
    let permissionRoleId;

    try {
        permissionRoleId = requireConfig("blacklistPermissionRoleId");
    } catch (error) {
        return safeReply(interaction, error.message);
    }

    if (!memberHasRole(interaction.member, permissionRoleId)) {
        return safeReply(interaction, "You do not have permission to use this command.");
    }

    const user = interaction.options.getUser("user");
    const guild = interaction.guild;
    const key = `${guild.id}:${user.id}`;
    const lock = forcedNicknames[key];

    if (!lock) {
        return safeReply(interaction, `${user} does not have a forced nickname lock.`);
    }

    const member = await guild.members.fetch(user.id).catch(() => null);

    // If the member left the server, remove the saved lock.
    if (!member) {
        delete forcedNicknames[key];

        try {
            saveJSON(FORCED_NICK_FILE, forcedNicknames);
        } catch (error) {
            console.error("Could not save nickname lock removal:", error);
            forcedNicknames[key] = lock;

            return safeReply(interaction, "I couldn't save the removal. Check file permissions.");
        }

        return safeReply(
            interaction,
            `The forced nickname lock has been removed for ${user}. They are no longer in the server.`
        );
    }

    if (member.id === guild.ownerId) {
        return safeReply(interaction, "The server owner cannot be managed by this command.");
    }

    const botMember = guild.members.me;

    if (!botMember?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
        return safeReply(interaction, "I need the Manage Nicknames permission.");
    }

    if (member.roles.highest.position >= botMember.roles.highest.position) {
        return safeReply(interaction, "I cannot manage this member's nickname because of role hierarchy.");
    }

    await interaction.deferReply();

    // Remove the lock before resetting the nickname.
    delete forcedNicknames[key];

    try {
        saveJSON(FORCED_NICK_FILE, forcedNicknames);
    } catch (error) {
        console.error("Could not save nickname lock removal:", error);
        forcedNicknames[key] = lock;

        return interaction.editReply({
            content: "I couldn't remove the nickname lock. Check file permissions."
        });
    }

    try {
        await member.setNickname(
            null,
            `Forced nickname lock removed by ${interaction.user.tag}`
        );

        return interaction.editReply({
            content: `${user} has had their forced nickname removed.`
        });
    } catch (error) {
        console.error("Nickname reset error:", error);

        return interaction.editReply({
            content: `The lock has been removed for ${user}, but I couldn't reset their nickname. Check my permissions and role hierarchy.`
        });
    }
}


const truthPrompts = [
    "What is the funniest thing you've seen happen in a Discord server?",
    "Have you ever sent a message to the wrong channel?",
    "Which person in this server would be the best gaming teammate?",
    "What is your most embarrassing gaming moment?",
    "What is the weirdest username you've ever seen online?",
    "Have you ever pretended to be online when you weren't?",
    "Which game could you play for hours without getting bored?",
    "What is the funniest excuse you've used for losing a game?",
    "Which Discord server do you spend the most time in?",
    "What's one gaming skill you wish you were better at?",
    "Have you ever accidentally pinged everyone?",
    "Who in this server has the funniest messages?",
    "What's the longest you've spent in one gaming session?",
    "What's your funniest online misunderstanding?",
    "If you could change your username to anything, what would it be?"
];

const darePrompts = [
    "Send your next message using only emojis.",
    "Change your gaming status to something funny for 10 minutes.",
    "Type a sentence without using the letter 'e'.",
    "Describe your favourite game using exactly 3 words.",
    "Write a dramatic victory speech for your last gaming win.",
    "Send a friendly compliment to someone in this server.",
    "Talk like an NPC in chat for your next 3 messages.",
    "Describe your main game as if it were a movie trailer.",
    "Write a fake patch note for your favourite game.",
    "Use only lowercase letters for your next 5 messages.",
    "Invent a ridiculous new rank for your clan.",
    "Send a message that sounds like an official server announcement but is completely harmless.",
    "Describe your gaming setup using only emojis.",
    "Make up a funny title for the person above you in chat.",
    "Write a two-line rap about your Discord server."
];

function getRandomPrompt(prompts) {
    return prompts[Math.floor(Math.random() * prompts.length)];
}


// ==================== INTERACTIONS ====================



client.on("interactionCreate", async interaction => {

    // TRUTH OR DARE BUTTONS
    if (interaction.isButton()) {
        if (
            interaction.customId !== "truth_dare_truth" &&
            interaction.customId !== "truth_dare_dare"
        ) return;

        // Get the ID of the person who started the game.
        const footer = interaction.message.embeds[0]?.footer?.text;
        const commandUserId = footer?.startsWith("TORD_OWNER:")
            ? footer.slice("TORD_OWNER:".length)
            : null;

        // Reject anyone else privately.
        if (!commandUserId || interaction.user.id !== commandUserId) {
            return interaction.reply({
                content: "❌ Only the person who started this Truth or Dare game can choose!",
                ephemeral: true
            });
        }

        const isTruth = interaction.customId === "truth_dare_truth";
        const prompt = getRandomPrompt(
            isTruth ? truthPrompts : darePrompts
        );

        const resultEmbed = new EmbedBuilder()
            .setColor(isTruth ? 0x3498DB : 0xE74C3C)
            .setTitle(isTruth ? "🔵 TRUTH" : "🔴 DARE")
            .setDescription(prompt)
          .setFooter({
    text: `AFK_OWNER:${interaction.user.id}`
});
        return interaction.reply({
            embeds: [resultEmbed],
            ephemeral: false
        });
    }

    // TRUTH OR DARE SLASH COMMAND
    if (
        interaction.isChatInputCommand() &&
        interaction.commandName === "truth-or-dare"
    ) {
        const gameEmbed = new EmbedBuilder()
            .setColor(0xED6474)
            .setTitle("🎭 Truth or Dare")
            .setDescription(
                `${interaction.user} Choose Truth or Dare!`
            )
            .setFooter({
                text: `TORD_OWNER:${interaction.user.id}`
            });

        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId("truth_dare_truth")
                .setLabel("Truth")
                .setEmoji("🔵")
                .setStyle(ButtonStyle.Primary),

            new ButtonBuilder()
                .setCustomId("truth_dare_dare")
                .setLabel("Dare")
                .setEmoji("🔴")
                .setStyle(ButtonStyle.Danger)
        );

        return interaction.reply({
            embeds: [gameEmbed],
            components: [buttons],
            ephemeral: false
        });
    }

    // KEEP YOUR OTHER EXISTING INTERACTION HANDLERS HERE!

});

client.on("interactionCreate", async interaction => {
    try {
        if (
            interaction.isButton() &&
            (
                interaction.customId.startsWith("blreq_approve:") ||
                interaction.customId.startsWith("blreq_deny:")
            )
        ) {
            await handleBlacklistRequestButton(interaction);
            return;
        }

// ==================== ECONOMY COMMANDS ====================

if (interaction.isChatInputCommand() && interaction.commandName === "add") {
    if (interaction.options.getSubcommand() !== "coins") return;

    const allowedRoleId = config.economyAdminRoleId;

    if (
        !allowedRoleId ||
        !interaction.member.roles.cache.has(allowedRoleId)
    ) {
        return interaction.reply({
            content: "You do not have permission to add coins.",
            ephemeral: true
        });
    }

    const user = interaction.options.getUser("user");
    const amount = interaction.options.getInteger("amount");
    const key = `${interaction.guild.id}:${user.id}`;

    if (!economyData[key]) {
        economyData[key] = { coins: 0 };
    }

    economyData[key].coins += amount;

    try {
        saveJSON(ECONOMY_FILE, economyData);
    } catch (error) {
        economyData[key].coins -= amount;
        console.error("[Economy] Save error:", error);

        return interaction.reply({
            content: "Could not save the coins. Please try again.",
            ephemeral: true
        });
    }

    return interaction.reply({
        content: `💰 Added **${amount.toLocaleString()} coins** to ${user}!\nTheir new balance is **${economyData[key].coins.toLocaleString()} coins**.`,
        ephemeral: false
    });
}

if (interaction.commandName === "balance") {
    const targetUser =
        interaction.options.getUser("user") || interaction.user;

    const economyKey = `${interaction.guild.id}:${targetUser.id}`;
    const coins = economyData[economyKey]?.coins || 0;

    const embed = new EmbedBuilder()
        .setColor(0xED6474)
        .setTitle("💰 Coin Balance")
        .setDescription(
            `**${targetUser.username}** currently has **${coins.toLocaleString()} coins**.`
        )
        .setThumbnail(targetUser.displayAvatarURL());

    return interaction.reply({ embeds: [embed] });
}

// ================= CUSTOM ROLE MODAL SUBMISSION =================

if (
    interaction.isModalSubmit() &&
    interaction.customId === "custom_role_modal"
) {
    const roleName = interaction.fields
        .getTextInputValue("custom_role_name")
        .trim();

    let roleColor = interaction.fields
        .getTextInputValue("custom_role_color")
        .trim();

    if (!/^#?[0-9A-Fa-f]{6}$/.test(roleColor)) {
        return interaction.reply({
            content: "❌ Invalid colour! Enter a HEX colour such as `#FF0000`.",
            ephemeral: true
        });
    }

    if (!roleColor.startsWith("#")) {
        roleColor = `#${roleColor}`;
    }

    const accountKey = `${interaction.guild.id}:${interaction.user.id}`;

    if (!economyData[accountKey]) {
        economyData[accountKey] = { coins: 0 };
    }

    const balance = economyData[accountKey].coins;

    if (balance < CUSTOM_ROLE_PRICE) {
        return interaction.reply({
            content:
                `❌ You need **${CUSTOM_ROLE_PRICE} coins** to create a custom role.\n` +
                `Your balance: **${balance} coins**.`,
            ephemeral: true
        });
    }

    const botMember = await interaction.guild.members.fetchMe();

    if (!botMember.permissions.has("ManageRoles")) {
        return interaction.reply({
            content: "❌ I need the **Manage Roles** permission to create roles.",
            ephemeral: true
        });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
        const newRole = await interaction.guild.roles.create({
            name: roleName,
            color: roleColor,
            reason: `Custom role purchased by ${interaction.user.tag}`
        });

        const member = await interaction.guild.members.fetch(
            interaction.user.id
        );

        await member.roles.add(newRole);

        economyData[accountKey].coins -= CUSTOM_ROLE_PRICE;
        saveJSON(ECONOMY_FILE, economyData);

        await interaction.editReply(
            `🎉 **Custom Role Created Successfully!**\n\n` +
            `**Role:** ${newRole}\n` +
            `**Colour:** ${roleColor}\n` +
            `**Price:** ${CUSTOM_ROLE_PRICE} coins\n` +
            `**Remaining Balance:** ${economyData[accountKey].coins} coins`
        );

    } catch (error) {
        console.error("Custom Role Creation Error:", error);

        await interaction.editReply(
            "❌ Something went wrong while creating your role. Please check my role permissions and role hierarchy."
        );
    }

    return;
}

// ==================== ECONOMY SHOP ====================

if (interaction.commandName === "shop") {
    const embed = new EmbedBuilder()
        .setColor(0xED6474)
        .setTitle("🛒 Saikyo Coin Shop")
        .setDescription(
            `**Custom Role — ${CUSTOM_ROLE_PRICE.toLocaleString()} coins**\n` +
            `Create your own Discord role with a custom name and colour!`
        )
        .setFooter({ text: "Choose an item below to purchase." });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("shop_custom_role")
            .setLabel("Buy Custom Role")
            .setEmoji("🎨")
            .setStyle(ButtonStyle.Primary)
    );

    return interaction.reply({
        embeds: [embed],
        components: [row]
    });
}

// ================= CUSTOM ROLE SHOP BUTTON =================

if (
    interaction.isButton() &&
    interaction.customId === "shop_custom_role"
) {
    const modal = new ModalBuilder()
        .setCustomId("custom_role_modal")
        .setTitle("Create Your Custom Role");

    const roleNameInput = new TextInputBuilder()
        .setCustomId("custom_role_name")
        .setLabel("What should your role be called?")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Enter your role name")
        .setMaxLength(100)
        .setRequired(true);

    const roleColorInput = new TextInputBuilder()
        .setCustomId("custom_role_color")
        .setLabel("Enter your HEX colour")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("#FF0000")
        .setMaxLength(7)
        .setRequired(true);

    modal.addComponents(
        new ActionRowBuilder().addComponents(roleNameInput),
        new ActionRowBuilder().addComponents(roleColorInput)
    );

    await interaction.showModal(modal);
    return;
}

// ==================== GIFT CONFIRMATION BUTTONS ====================

if (
    interaction.isButton() &&
    (
        interaction.customId.startsWith("gift_confirm:") ||
        interaction.customId.startsWith("gift_cancel:")
    )
) {
    const [action, confirmationId] = interaction.customId.split(":");

    const gift = pendingGiftTransfers.get(confirmationId);

    if (!gift) {
        return interaction.reply({
            content: "❌ This gift confirmation is no longer available.",
            ephemeral: true
        });
    }

    if (interaction.user.id !== gift.senderId) {
        return interaction.reply({
            content: "❌ Only the person who started this gift can confirm it.",
            ephemeral: true
        });
    }

    if (Date.now() > gift.expiresAt) {
        pendingGiftTransfers.delete(confirmationId);

        return interaction.update({
            content: "⌛ This gift confirmation has expired.",
            components: []
        });
    }

    if (action === "gift_cancel") {
        pendingGiftTransfers.delete(confirmationId);

        return interaction.update({
            content: "❌ **Gift cancelled.** No coins were transferred.",
            components: []
        });
    }

    const senderKey = `${gift.guildId}:${gift.senderId}`;
    const recipientKey = `${gift.guildId}:${gift.recipientId}`;

    if (!economyData[senderKey]) {
        economyData[senderKey] = { coins: 0 };
    }

    if (!economyData[recipientKey]) {
        economyData[recipientKey] = { coins: 0 };
    }

    const senderBalance = Number(economyData[senderKey].coins) || 0;
    const recipientBalance = Number(economyData[recipientKey].coins) || 0;

    if (senderBalance < gift.amount) {
        pendingGiftTransfers.delete(confirmationId);

        return interaction.update({
            content: "❌ Your balance is no longer high enough for this gift.",
            components: []
        });
    }

    // Transfer the coins.
    economyData[senderKey].coins = senderBalance - gift.amount;
    economyData[recipientKey].coins = recipientBalance + gift.amount;

    try {
        saveJSON(ECONOMY_FILE, economyData);
    } catch (error) {
        // Restore both balances if saving fails.
        economyData[senderKey].coins = senderBalance;
        economyData[recipientKey].coins = recipientBalance;

        console.error("[Economy] Gift save error:", error);

        return interaction.reply({
            content: "❌ The gift could not be saved. Please try again.",
            ephemeral: true
        });
    }

    pendingGiftTransfers.delete(confirmationId);

    return interaction.update({
        content:
            `🎉 **Coin Gift Successful!**\n\n` +
            `<@${gift.senderId}> gifted **${gift.amount.toLocaleString()} coins** ` +
            `to <@${gift.recipientId}>!\n\n` +
            `**Your remaining balance:** ` +
            `${economyData[senderKey].coins.toLocaleString()} coins`,
        components: [],
        allowedMentions: {
            users: [gift.senderId, gift.recipientId]
        }
    });
}

        if (!interaction.isChatInputCommand()) return;

                // ==================== /CHAT ====================

        if (interaction.commandName === "chat") {
    const permissionRoleId = config.blacklistPermissionRoleId;

    if (!interaction.guild) {
        return interaction.reply({
            content: "This command can only be used in a server.",
            ephemeral: true
        });
    }

    if (
        !permissionRoleId ||
        !interaction.member.roles.cache.has(permissionRoleId)
    ) {
        return interaction.reply({
            content: "You don't have permission to toggle automatic chat.",
            ephemeral: true
        });
    }

    const guildId = interaction.guildId;
    const previousState = Boolean(chatModes[guildId]);

    chatModes[guildId] = !previousState;

    try {
        saveJSON(CHAT_MODE_FILE, chatModes);
    } catch (error) {
        chatModes[guildId] = previousState;
        console.error("[Saikyo AI] Failed to save chat mode:", error);

        return interaction.reply({
            content: "Failed to save chat mode. Check the console.",
            ephemeral: true
        }); 
    }

  
return interaction.reply({
    content: chatModes[guildId]
        ? "💬 **Chat: ON** — Saikyo can respond to messages, mentions, and replies!"
        : "🔇 **Chat: OFF** — Saikyo will ignore all messages, pings, and replies.",
    ephemeral: false
});

}

        if (!interaction.guild) {
            return safeReply(
                interaction,
                "This command can only be used inside a server."
            );
        }

        if (interaction.commandName === "forcenick") {
    await handleForceNick(interaction);
    return;
}

if (interaction.commandName === "forceremove") {
    await handleForceRemove(interaction);
    return;
}

        
        if (
            interaction.commandName === "sets" &&
            interaction.options.getSubcommand() === "won"
        ) {
            const user = interaction.options.getUser("user");

            const matches = setsHistory.filter(match =>
                match.player1Id === user.id ||
                match.player2Id === user.id
            );

            const totalSets = matches.length;
            const setsWon = matches.filter(
                match => match.winnerId === user.id
            ).length;
            const setsLost = totalSets - setsWon;

            const scoreLines = matches
                .slice()
                .reverse()
                .map(match => {
                    const opponentId =
                        match.player1Id === user.id
                            ? match.player2Id
                            : match.player1Id;

                    return `**${match.scores} to <@${match.winnerId}>** — vs <@${opponentId}>`;
                });

            const embed = new EmbedBuilder()
                .setColor(RED)
                .setTitle(`🏆 Set History — ${user.username}`)
                .setThumbnail(user.displayAvatarURL())
                .setDescription(
                    `**Total Sets:** ${totalSets} | ` +
                    `**Sets Won:** ${setsWon} | ` +
                    `**Sets Lost:** ${setsLost}`
                )
                .addFields({
                    name: "Match Scores",
                    value: scoreLines.length
                        ? scoreLines.slice(0, 20).join("\n")
                        : "No recorded sets found for this player."
                })
                .setFooter({
                    text: totalSets > 20
                        ? "Showing the 20 most recent recorded sets."
                        : "Saikyo Set Records"
                })
                .setTimestamp();

            return interaction.reply({
                embeds: [embed],
                ephemeral: false
            });
        }


        if (interaction.commandName === "leaderboard") {
            await handleLeaderboard(interaction);
            return;
        }

        if (interaction.commandName === "edit-leaderboard") {
            await handleEditLeaderboard(interaction);
            return;
        }

        if (interaction.commandName === "tryout") {
            if (interaction.options.getSubcommand() === "result") {
                await handleTryout(interaction);
            }

            return;
        }

        if (interaction.commandName === "blacklist") {
            const subcommand = interaction.options.getSubcommand();

            if (subcommand === "add") {
                await handleBlacklistAdd(interaction);
            } else if (subcommand === "history") {
                await handleBlacklistHistory(interaction);
            } else if (subcommand === "request") {
                await handleBlacklistRequest(interaction);
            }

            return;
        }

        if (interaction.commandName === "unblacklist") {
            await handleUnblacklist(interaction);
            return;
        }

        if (interaction.commandName === "give") {
            if (interaction.options.getSubcommand() === "access") {
                await handleGiveAccess(interaction);
            }

            return;
        }

       
      
        if (interaction.commandName === "war") {
            if (interaction.options.getSubcommand() === "scores") {
                await handleWarScores(interaction);
            }

            return;
        }

        if (interaction.commandName === "set-scores") {
            const allowedRoleId = "1551521639718715423";
            const scoresChannelId = "1549065953784889364";

            if (!interaction.member.roles.cache.has(allowedRoleId)) {
                return safeReply(
                    interaction,
                    "You do not have permission to use this command."
                );
            }

            const player1 = interaction.options.getUser("player1");
            const player2 = interaction.options.getUser("player2");
            const referee = interaction.options.getUser("referee");
            const scores = interaction.options.getString("scores");
            const region = interaction.options.getString("region");
            const note = interaction.options.getString("note");

          
const scoreMatch = scores.match(/^\s*(\d+)\s*-\s*(\d+)\s*$/);

if (!scoreMatch) {
    return safeReply(
        interaction,
        "Enter scores in number format, such as 5-0 or 5-4."
    );
}

const player1Score = Number(scoreMatch[1]);
const player2Score = Number(scoreMatch[2]);

if (player1Score === player2Score) {
    return safeReply(
        interaction,
        "Tied scores are not supported. Enter the winning match score."
    );
}

const winner = player1Score > player2Score ? player1 : player2;
const loser = player1Score > player2Score ? player2 : player1;


            await interaction.deferReply({ ephemeral: true });

            try {
                const channel = await interaction.guild.channels.fetch(
                    scoresChannelId
                );

                if (!channel || !channel.isTextBased()) {
                    return interaction.editReply(
                        "I couldn't find the scores announcement channel."
                    );
                }

const announcement =
    `# <@${player1.id}> vs <@${player2.id}>\n\n` +
    `- Scores - ${scores}\n` +
    `- Region - ${region}\n` +
    `- Note - ${note}\n` +
    `-# Referee - <@${referee.id}>`;


                
await channel.send({
    content: announcement,
    allowedMentions: {
        users: [player1.id, player2.id, referee.id],
        parse: []
    }
});

   
setsHistory.push({
    player1Id: player1.id,
    player2Id: player2.id,
    winnerId: winner.id,
    loserId: loser.id,
    scores: `${player1Score}-${player2Score}`,
    region,
    note,
    refereeId: referee.id,
    recordedAt: new Date().toISOString()
});

saveJSON(SETS_HISTORY_FILE, setsHistory);


                return interaction.editReply(
                    `Scores announcement sent to <#${scoresChannelId}>!`
                );
            } catch (error) {
                console.error("[SET-SCORES] Error:", error);

                return interaction.editReply(
                    "Failed to send the announcement. Check the console and channel permissions."
                );
            }
        }

            } catch (error) {
        console.error("Interaction error:", error);

        await safeReply(
            interaction,
            "Something went wrong while executing that command."
        );
    }
});

// ==================== READY ====================

client.once("ready", async () => {
    console.log(`Logged in as ${client.user.tag}`);

    try {
        await registerCommands();
        await sendEconomyShop();
    } catch (error) {
        console.error(error);
    }
});

async function startBot() {
    try {
        requireConfig("token");
        requireConfig("clientId");
        requireConfig("guildId");

        await client.login(config.token.trim());
    } catch (error) {
        console.error("Bot startup failed:", error.message);
    }
}


client.on("messageCreate", async message => {
    if (!message.guild || message.author.bot || !client.user) return;

    const guildId = message.guild.id;
    const userId = message.author.id;

    // ==================== BALANCE COMMAND ====================

if (message.content.trim().toLowerCase() === "saikyo balance") {
    const accountKey = `${guildId}:${userId}`;
    const balance = economyData[accountKey]?.coins || 0;

    return message.reply(
        `💰 **${message.author.username}'s Balance**\n` +
        `You currently have **${balance.toLocaleString()} Saikyo Coins**.`
    );
}


    // ==================== GAMBLE SYSTEM ====================

    const gambleMatch = message.content.trim().match(
    /^saikyo\s+gamble\s+(\d+)$/i
);


if (gambleMatch) {
    const wager = Number(gambleMatch[1]);
    const accountKey = `${guildId}:${userId}`;

    if (!Number.isSafeInteger(wager) || wager <= 0) {
        return message.reply("❌ Enter a valid coin amount.");
    }

    if (!economyData[accountKey]) {
        economyData[accountKey] = { coins: 0 };
    }

    const balance = economyData[accountKey].coins;

    if (wager > balance) {
        return message.reply(
            `❌ Not enough coins! Your balance: **${balance}**`
        );
    }

    const won = Math.random() < 0.5;

    if (won) {
        economyData[accountKey].coins += wager;
    } else {
        economyData[accountKey].coins -= wager;
    }

    try {
        saveJSON(ECONOMY_FILE, economyData);
    } catch (error) {
        economyData[accountKey].coins = balance;
        console.error("[Economy] Gamble save error:", error);
        return message.reply("❌ Couldn't save your gamble. Try again.");
    }


if (won) {
    return message.channel.send(
        `🎉 **YOU WON!**\n\n` +
        `Wager: **${wager} coins**\n` +
        `Total payout: **${wager * 2} coins**\n` +
        `New balance: **${economyData[accountKey].coins} coins**`
    );
}

return message.channel.send(
    `💀 **YOU LOST!**\n\n` +
    `Lost: **${wager} coins**\n` +
    `Remaining balance: **${economyData[accountKey].coins} coins**`
);

}


    // ==================== COIN GIFT COMMAND ====================

const giftMatch = message.content.trim().match(
    /^saikyo\s+gift\s+<@!?(\d+)>\s+(\d+)$/i
);

const giftCommandStarted = /^saikyo\s+gift\b/i.test(
    message.content.trim()
);

if (giftCommandStarted) {
    if (!giftMatch) {
        return message.reply(
            "❌ Incorrect format!\nUse: `Saikyo gift @User 500`"
        );
    }

    const recipientId = giftMatch[1];
    const amount = Number(giftMatch[2]);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        return message.reply("❌ Please enter a valid coin amount.");
    }

    if (recipientId === userId) {
        return message.reply("❌ You cannot gift coins to yourself.");
    }

    if (recipientId === client.user.id) {
        return message.reply("❌ You cannot gift coins to the bot.");
    }

    const recipient = await message.guild.members
        .fetch(recipientId)
        .catch(() => null);

    if (!recipient) {
        return message.reply(
            "❌ That user must be a member of this server."
        );
    }

    const senderKey = `${guildId}:${userId}`;
    const recipientKey = `${guildId}:${recipientId}`;

    if (!economyData[senderKey]) {
        economyData[senderKey] = { coins: 0 };
    }

    const senderBalance = Number(economyData[senderKey].coins) || 0;

    if (amount > senderBalance) {
        return message.reply(
            `❌ You don't have enough coins!\n` +
            `Your balance: **${senderBalance.toLocaleString()} coins**`
        );
    }

    const confirmationId =
        `${Date.now()}${Math.floor(Math.random() * 10000)}`;

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`gift_confirm:${confirmationId}`)
            .setLabel("Confirm Gift")
            .setEmoji("💰")
            .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
            .setCustomId(`gift_cancel:${confirmationId}`)
            .setLabel("Cancel")
            .setStyle(ButtonStyle.Danger)
    );

    const confirmationMessage = await message.reply({
        content:
            `🎁 **Coin Gift Confirmation**\n\n` +
            `${message.author}, are you sure you want to gift ` +
            `**${amount.toLocaleString()} coins** to <@${recipientId}>?\n\n` +
            `Your current balance: **${senderBalance.toLocaleString()} coins**\n` +
            `-# This confirmation expires in 60 seconds.`,
        components: [row],
        allowedMentions: {
            users: [userId, recipientId]
        }
    });

    pendingGiftTransfers.set(confirmationId, {
        senderId: userId,
        recipientId,
        guildId,
        amount,
        messageId: confirmationMessage.id,
        expiresAt: Date.now() + GIFT_CONFIRMATION_TIME
    });

    return;
}

    // ==================== CHAT COIN REWARDS ====================

    const economyKey = `${guildId}:${userId}`;
    const now = Date.now();
    const lastReward = economyCooldowns.get(economyKey) || 0;

    if (
        message.content.trim().length > 0 &&
        now - lastReward >= CHAT_COIN_COOLDOWN
    ) {
        if (!economyData[economyKey]) {
            economyData[economyKey] = { coins: 0 };
        }

        economyData[economyKey].coins += CHAT_COIN_REWARD;

        try {
            saveJSON(ECONOMY_FILE, economyData);
            economyCooldowns.set(economyKey, now);
        } catch (error) {
            economyData[economyKey].coins -= CHAT_COIN_REWARD;
            console.error("[Economy] Chat reward save error:", error);
        }
    }

    // AI CHAT SYSTEM
    if (!chatModes[guildId]) return;

    const mentionedBot = message.mentions.users.has(client.user.id);
    let replyingToBot = false;

    try {
        if (message.reference?.messageId) {
            const referencedMessage = await message.fetchReference()
                .catch(() => null);

            replyingToBot =
                referencedMessage?.author?.id === client.user.id;
        }

        const automaticMessage = !mentionedBot && !replyingToBot;

        if (automaticMessage && !message.content.trim()) return;
        if (message.content.trim().startsWith("/")) return;

        if (aiRequestsInProgress.has(guildId)) return;

        const now = Date.now();
        const userKey = `${guildId}:${userId}`;
        const lastUserRequest = aiUserCooldowns.get(userKey) || 0;

        if (now - lastUserRequest < AI_USER_COOLDOWN) return;

        if (automaticMessage) {
            const lastAutoReply =
                aiAutoChatCooldowns.get(guildId) || 0;

            if (now - lastAutoReply < AI_AUTO_CHAT_COOLDOWN) return;
        }

        const prompt = message.content
            .replace(new RegExp(`<@!?${client.user.id}>`, "g"), "")
            .trim()
            .slice(0, 2000) || "Hey Saikyo!";

        if (!process.env.GROQ_API_KEY) {
            return message.reply(
                "My AI API key isn't configured. Please contact the bot owner."
            );
        }

        const historyKey = `${guildId}:${userId}`;

        if (!Array.isArray(aiChatHistory[historyKey])) {
            aiChatHistory[historyKey] = [];
        }

        aiRequestsInProgress.add(guildId);
        aiUserCooldowns.set(userKey, now);

        if (automaticMessage) {
            aiAutoChatCooldowns.set(guildId, now);
        }

        await message.channel.sendTyping();

        const response = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [
                {
                    role: "system",
                    content:
                        SAIKYO_AI_INSTRUCTIONS +
                        "\nKeep Discord replies concise, usually under 100 words. " +
                        "Never produce unnecessarily long responses."
                },
                ...aiChatHistory[historyKey].slice(-8),
                {
                    role: "user",
                    content: prompt
                }
            ],
            max_tokens: AI_MAX_OUTPUT_TOKENS
        });

        const answer =
            response.choices[0]?.message?.content?.trim();

        if (!answer) {
            await message.reply(
                "I couldn't come up with a response, bro!"
            );
            return;
        }

        aiChatHistory[historyKey].push(
            { role: "user", content: prompt },
            { role: "assistant", content: answer }
        );

        aiChatHistory[historyKey] =
            aiChatHistory[historyKey].slice(-8);

        try {
            saveJSON(AI_HISTORY_FILE, aiChatHistory);
        } catch (error) {
            console.error(
                "[Saikyo AI] History save failed:",
                error
            );
        }

        const shortAnswer =
            answer.slice(0, AI_MAX_REPLY_LENGTH);

        await message.reply({
            content: `<@${userId}> ${shortAnswer}`,
            allowedMentions: {
                users: [userId],
                repliedUser: false
            }
        });

    } catch (error) {
        console.error("[Saikyo AI] Error:", error);

        await message.reply(
            "My AI ran into an error. Try again later, bro!"
        ).catch(() => {});

    } finally {
        aiRequestsInProgress.delete(guildId);
    }
});

console.log("[Saikyo AI] Message listener loaded.");

// ==================== AUTOMATIC SHOP TEMPLATE ====================

async function sendEconomyShop() {
    try {
        const channel = await client.channels.fetch(SHOP_CHANNEL_ID);

        if (!channel || !channel.isTextBased()) {
            console.log("[Economy] Shop channel not found.");
            return;
        }

        const shopEmbed = new EmbedBuilder()
            .setColor("#ED6474")
            .setTitle("🛒 SAIKYO COIN SHOP")
            .setDescription(
                "Welcome to the Saikyo Coin Shop!\n\n" +
                "Spend your hard-earned coins on exclusive rewards."
            )
            .addFields({
                name: "🎨 Custom Role",
                value:
                    `Price: **${CUSTOM_ROLE_PRICE.toLocaleString()} Coins**\n` +
                    "Create your own custom role with your preferred name and colour."
            })
            .setFooter({ text: "Saikyo Economy System" });

        const shopButton = new ButtonBuilder()
            .setCustomId("shop_custom_role")
            .setLabel("Purchase Custom Role")
            .setEmoji("🎨")
            .setStyle(ButtonStyle.Primary);

        const row = new ActionRowBuilder()
            .addComponents(shopButton);

        await channel.send({
            embeds: [shopEmbed],
            components: [row]
        });

        console.log("[Economy] Shop template posted.");

    } catch (error) {
        console.error("[Economy] Shop posting error:", error);
    }
}

startBot();
